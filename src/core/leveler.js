/*
 * OpenPlan resource leveler: serial resource leveling with incremental
 * forward propagation, tropical late-finish bounds and binary min-heaps.
 */

// Binary min-heap helpers for incremental propagation and dynamic-slack ready selection.
function heapPush(h, item, less) {
  var i = h.length;
  h.push(item);
  while (i > 0) {
    var p = (i - 1) >> 1;
    if (!less(item, h[p])) break;
    h[i] = h[p];
    i = p;
  }
  h[i] = item;
}

function heapPop(h, less) {
  var top = h[0];
  var last = h.pop();
  var len = h.length;
  if (len > 0) {
    var i = 0;
    while (true) {
      var l = (i << 1) + 1;
      if (l >= len) break;
      var r = l + 1;
      var best = r < len && less(h[r], h[l]) ? r : l;
      if (!less(h[best], last)) break;
      h[i] = h[best];
      i = best;
    }
    h[i] = last;
  }
  return top;
}

// Grow a typed Float64Array buffer on demand (optional fillVal initializes the new tail).
function ensureFloatBuf(bufs, ri, need, fillVal) {
  var cur = bufs[ri];
  if (need < cur.length) return cur;
  var nextLen = cur.length || 256;
  while (nextLen <= need) nextLen <<= 1;
  var next = new Float64Array(nextLen);
  if (fillVal) next.fill(fillVal, cur.length);
  next.set(cur);
  bufs[ri] = next;
  return next;
}

// Compute split working segments relative to a task's start (for tasks without actualFinish and with duration > 0).
function relSegments(t, d) {
  var raw = t.splits;
  if (!raw || !raw.length) return [[0, d]];
  var valid = [], j, s0;
  for (j = 0; j < raw.length; j++) {
    s0 = raw[j];
    if (s0.at > 0 && s0.at < d) valid.push(s0);
  }
  if (!valid.length) return [[0, d]];
  if (valid.length > 1) valid.sort(function (x, y) { return x.at - y.at; });
  var out = [], o = 0, cur = 0;
  for (j = 0; j < valid.length; j++) {
    s0 = valid[j];
    out.push([cur, cur + (s0.at - o)]);
    cur += (s0.at - o) + (+s0.gap || 0);
    o = s0.at;
  }
  out.push([cur, cur + d - o]);
  return out;
}

// Decompose backward-pass late finish into LF[i] = min(projEF + lfRel[i], lfBound[i]),
// which stays exact for any projEF as long as task spans (EF0 - ES0) do not change.
function computeTropicalBounds(ctx) {
  var g = ctx.g, n = g.n, order = g.order, succs = g.succs;
  var cType = ctx.cType, cStartIdx = ctx.cStartIdx, cFinishIdx = ctx.cFinishIdx, deadlineIdx = ctx.deadlineIdx;
  var ES0 = ctx.ES0, EF0 = ctx.EF0;
  var lfRel = ctx.lfRel || new Float64Array(n);
  var lsRel = new Float64Array(n);
  var lfBound = ctx.lfBound || new Float64Array(n);
  var lsBound = new Float64Array(n);
  var sp2 = ctx.sp2 || new Float64Array(n);
  var seen = new Uint8Array(n);
  var k, i, j, sv, e, s, rLf, bLf, c, ct, cd;

  for (k = order.length - 1; k >= 0; k--) {
    i = order[k];
    s = EF0[i] - ES0[i];
    sp2[i] = s;
    rLf = 0;
    bLf = Infinity;
    sv = succs[i];
    for (j = 0; j < sv.length; j++) {
      e = sv[j];
      if (!seen[e.to]) continue;
      if (e.type === 0) { c = lsRel[e.to] - e.lag; if (c < rLf) rLf = c; c = lsBound[e.to] - e.lag; if (c < bLf) bLf = c; }
      else if (e.type === 1) { c = lsRel[e.to] - e.lag + s; if (c < rLf) rLf = c; c = lsBound[e.to] - e.lag + s; if (c < bLf) bLf = c; }
      else if (e.type === 2) { c = lfRel[e.to] - e.lag; if (c < rLf) rLf = c; c = lfBound[e.to] - e.lag; if (c < bLf) bLf = c; }
      else { c = lfRel[e.to] - e.lag + s; if (c < rLf) rLf = c; c = lfBound[e.to] - e.lag + s; if (c < bLf) bLf = c; }
    }
    ct = cType[i];
    if ((ct === 3 || ct === 6) && (cd = cStartIdx[i]) >= 0 && cd + s < bLf) bLf = cd + s;
    if ((ct === 5 || ct === 7) && (cd = cFinishIdx[i]) >= 0 && cd < bLf) bLf = cd;
    if ((cd = deadlineIdx[i]) >= 0 && cd < bLf) bLf = cd;
    lfRel[i] = rLf;
    lsRel[i] = rLf - s;
    lfBound[i] = bLf;
    lsBound[i] = bLf - s;
    seen[i] = 1;
  }
  ctx.lfRel = lfRel;
  ctx.lfBound = lfBound;
  ctx.sp2 = sp2;
}

// Propagate a non-ALAP levelDelay increase forward through only reachable downstream nodes.
function propagateForward(ctx, startNode, propHeap, inProp) {
  var g = ctx.g, tasks = ctx.p.tasks;
  var preds = g.preds, succs = g.succs, spans = g.spans, topoPos = g.topoPos;
  var cType = ctx.cType, cStartIdx = ctx.cStartIdx, cFinishIdx = ctx.cFinishIdx;
  var aStartIdx = ctx.aStartIdx, aFinishIdx = ctx.aFinishIdx;
  var ES0 = ctx.ES0, EF0 = ctx.EF0, ES = ctx.ES, EF = ctx.EF;
  var lessTopo = function (a, b) { return topoPos[a] < topoPos[b]; };

  propHeap.length = 0;
  inProp[startNode] = 1;
  heapPush(propHeap, startNode, lessTopo);

  var anyChanged = false, projEFChanged = false, sp2Changed = false;
  var v, j, e, pv, sv, sp, es, ef, ls, ct, cd, oldEs, oldEf;

  while (propHeap.length) {
    v = heapPop(propHeap, lessTopo);
    inProp[v] = 0;
    sp = spans[v];
    es = 0;
    pv = preds[v];
    for (j = 0; j < pv.length; j++) {
      e = pv[j];
      if (e.type === 0) ls = EF0[e.from] + e.lag;
      else if (e.type === 1) ls = ES0[e.from] + e.lag;
      else if (e.type === 2) ls = EF0[e.from] + e.lag - sp;
      else ls = ES0[e.from] + e.lag - sp;
      if (ls > es) es = ls;
    }
    ct = cType[v];
    if (ct >= 2) {
      if (ct === 2 && (cd = cStartIdx[v]) >= 0) { if (cd > es) es = cd; }
      else if (ct === 4 && (cd = cFinishIdx[v]) >= 0) { if (cd - sp > es) es = cd - sp; }
      else if (ct === 6 && (cd = cStartIdx[v]) >= 0) es = cd;
      else if (ct === 7 && (cd = cFinishIdx[v]) >= 0) es = cd - sp;
    }
    es = (es > 0 ? es : 0) + (ct === 1 ? 0 : (+tasks[v].levelDelay || 0));
    if ((cd = aStartIdx[v]) >= 0) es = cd;
    ef = es + sp;
    if ((cd = aFinishIdx[v]) >= 0) {
      var minEf = es + (sp ? 1 : 0);
      ef = cd > minEf ? cd : minEf;
    }
    oldEs = ES0[v];
    oldEf = EF0[v];
    if (es !== oldEs || ef !== oldEf) {
      anyChanged = true;
      if ((ef - es) !== (oldEf - oldEs)) sp2Changed = true;
      ES0[v] = es; EF0[v] = ef;
      if (ct !== 1 || tasks[v].actualStart) { ES[v] = es; EF[v] = ef; }
      if (ef > ctx.projEF) { ctx.projEF = ef; projEFChanged = true; }
      sv = succs[v];
      for (j = 0; j < sv.length; j++) {
        var to = sv[j].to;
        if (!inProp[to]) {
          inProp[to] = 1;
          heapPush(propHeap, to, lessTopo);
        }
      }
    }
  }
  if (anyChanged && ctx.alapList.length) ctx.alapDirty = true;
  return { projEFChanged: projEFChanged, sp2Changed: sp2Changed };
}

export function createLeveler(deps) {
  var buildGraph = deps.buildGraph;
  var buildContext = deps.buildContext;
  var runFullCpm = deps.runFullCpm;
  var runAlapPass = deps.runAlapPass;
  var leafSegments = deps.leafSegments;

  // Check which resources are still overallocated without running full cost/EV/WBS scheduling.
  function findOverResources(p, ctx, workResMap, workCapOns, workConstCap, capCaches, workNames, workResObjs, staticRel) {
    if (ctx.alapDirty) runAlapPass(ctx);
    var numWork = workCapOns.length;
    if (!numWork) return [];
    var tasks = p.tasks, leaves = ctx.g.leaves, durs = ctx.g.durs, ES = ctx.ES, EF = ctx.EF;
    var initLen = Math.max(256, Math.ceil(ctx.projEF) + 64);
    var loads = new Array(numWork), maxDay = new Int32Array(numWork);
    var seenDay = new Array(numWork);
    var i, j, k, ri;
    for (i = 0; i < numWork; i++) {
      loads[i] = new Float64Array(initLen);
      maxDay[i] = -1;
      seenDay[i] = workConstCap[i] >= 0 ? null : new Uint8Array(initLen);
    }

    for (i = 0; i < leaves.length; i++) {
      var li = leaves[i], assigns = tasks[li].assignments;
      if (!assigns.length) continue;
      var rel = staticRel[li], es = ES[li], dynSegs = null;
      for (j = 0; j < assigns.length; j++) {
        var as = assigns[j];
        ri = workResMap[as.res];
        if (ri == null) continue;
        if (!rel && !dynSegs) dynSegs = leafSegments(tasks, durs, ES, EF, li);
        var segCount = rel ? rel.length : dynSegs.length;
        for (k = 0; k < segCount; k++) {
          var s0 = rel ? es + rel[k][0] : dynSegs[k][0];
          var s1 = rel ? es + rel[k][1] : dynSegs[k][1];
          var dStart = Math.floor(s0), dEnd = Math.ceil(s1);
          if (dStart >= dEnd) continue;
          var L = ensureFloatBuf(loads, ri, dEnd, 0);
          var SD = seenDay[ri];
          if (SD && dEnd >= SD.length) {
            var nextSD = new Uint8Array(L.length);
            nextSD.set(SD);
            seenDay[ri] = SD = nextSD;
          }
          for (var d = dStart; d < dEnd; d++) {
            var frac = Math.min(s1, d + 1) - Math.max(s0, d);
            if (frac > 0 && d >= 0) {
              L[d] += as.units * frac;
              if (SD) SD[d] = 1;
              if (d > maxDay[ri]) maxDay[ri] = d;
            }
          }
        }
      }
    }

    var left = [];
    for (i = 0; i < numWork; i++) {
      var md = maxDay[i];
      if (md < 0) continue;
      var L2 = loads[i], cCap = workConstCap[i];
      if (cCap >= 0) {
        var lim = cCap + 1e-9;
        for (j = 0; j <= md; j++) if (L2[j] > lim) { left.push(workNames[i]); break; }
      } else {
        var cArr = ensureFloatBuf(capCaches, i, md + 1, -1), capFn = workCapOns[i], SD2 = seenDay[i];
        var nonNeg = typeof workResObjs[i].maxUnits === 'number' && workResObjs[i].maxUnits >= 0;
        for (j = 0; j <= md; j++) {
          if (nonNeg ? L2[j] === 0 : !SD2[j]) continue;
          var cVal = cArr[j];
          if (cVal < 0) { cVal = capFn(j); cArr[j] = cVal; }
          if (L2[j] > cVal + 1e-9) { left.push(workNames[i]); break; }
        }
      }
    }
    return left;
  }

  function levelPass(p, ctx, movedSet, numWork, capCaches, leafWork, leafFixed, prio, staticRel, propHeap, inProp) {
    var g = ctx.g, n = g.n, tasks = p.tasks, leaves = g.leaves, durs = g.durs;
    var preds = g.preds, succs = g.succs, cType = ctx.cType;
    var ES0 = ctx.ES0, ES = ctx.ES, EF = ctx.EF, LS = ctx.LS;

    var initLen = Math.max(256, Math.ceil(ctx.projEF) + 64);
    var usage = new Array(numWork);
    var i, j, k;
    for (i = 0; i < numWork; i++) usage[i] = new Float64Array(initLen);

    var placed = new Uint8Array(n);
    var remPreds = new Int32Array(n);
    for (i = 0; i < leaves.length; i++) remPreds[leaves[i]] = preds[leaves[i]].length;

    // Ready queues: in fastMode we split non-ALAP ready tasks into unclamped (slack = projEF + c1)
    // and clamped (slack = c2) heaps so each pop is O(log N) even as projEF grows.
    // Heap keys snapshot ES0 into readyEs on enqueue so lazy-deleted entries keep immutable keys.
    var useFast = ctx.fastMode;
    var state = new Uint8Array(n); // 0=waiting, 1=unclamped, 2=clamped, 3=placed
    var readyEs = useFast ? new Float64Array(n) : null;
    var c1 = useFast ? new Float64Array(n) : null;
    var c2 = useFast ? new Float64Array(n) : null;
    var thresh = useFast ? new Float64Array(n) : null;
    var unclampedHeap = [], clampedHeap = [], threshHeap = [];
    var readyAlap = [];
    var readyList = []; // used when !useFast (cycles, non-dyadic decimals, or dynamic actualFinish spans)

    var lessUnclamped = function (a, b) {
      var d = readyEs[a] - readyEs[b]; if (d) return d < 0;
      d = prio[b] - prio[a]; if (d) return d < 0;
      d = c1[a] - c1[b]; if (d) return d < 0;
      return a < b;
    };
    var lessClamped = function (a, b) {
      var d = readyEs[a] - readyEs[b]; if (d) return d < 0;
      d = prio[b] - prio[a]; if (d) return d < 0;
      d = c2[a] - c2[b]; if (d) return d < 0;
      return a < b;
    };
    var lessThresh = function (a, b) { return thresh[a] < thresh[b]; };

    function enqueueReadyFast(idx) {
      if (cType[idx] === 1) {
        readyAlap.push(idx);
        return;
      }
      var lfR = ctx.lfRel[idx], lfB = ctx.lfBound[idx], s2 = ctx.sp2[idx], e0 = ES0[idx];
      readyEs[idx] = e0;
      c1[idx] = lfR - s2 - e0;
      c2[idx] = lfB - s2 - e0;
      var th = lfB - lfR;
      thresh[idx] = th;
      if (ctx.projEF <= th) {
        state[idx] = 1;
        heapPush(unclampedHeap, idx, lessUnclamped);
        if (th < Infinity) heapPush(threshHeap, idx, lessThresh);
      } else {
        state[idx] = 2;
        heapPush(clampedHeap, idx, lessClamped);
      }
    }

    function flushClamped() {
      var pef = ctx.projEF;
      while (threshHeap.length && thresh[threshHeap[0]] < pef) {
        var x = heapPop(threshHeap, lessThresh);
        if (state[x] === 1) {
          state[x] = 2;
          heapPush(clampedHeap, x, lessClamped);
        }
      }
    }

    function switchToExactList() {
      useFast = false;
      ctx.fastMode = false;
      readyList.length = 0;
      for (var qi = 0; qi < leaves.length; qi++) {
        var li2 = leaves[qi];
        if (!placed[li2] && remPreds[li2] === 0) readyList.push(li2);
      }
      runFullCpm(ctx, false);
    }

    function slackOfFast(idx) {
      var lf = ctx.projEF + ctx.lfRel[idx];
      var lb = ctx.lfBound[idx];
      if (lb < lf) lf = lb;
      return (lf - ctx.sp2[idx]) - ES[idx];
    }

    for (i = 0; i < leaves.length; i++) {
      var lf0 = leaves[i];
      if (remPreds[lf0] === 0) {
        if (useFast) enqueueReadyFast(lf0);
        else readyList.push(lf0);
      }
    }

    var placedCount = 0;
    while (placedCount < leaves.length) {
      var ri = -1;
      if (useFast) {
        while (unclampedHeap.length && state[unclampedHeap[0]] !== 1) heapPop(unclampedHeap, lessUnclamped);
        while (clampedHeap.length && state[clampedHeap[0]] !== 2) heapPop(clampedHeap, lessClamped);
        if (unclampedHeap.length && clampedHeap.length) {
          var u = unclampedHeap[0], v = clampedHeap[0];
          var cmp = (ES0[u] - ES0[v]) || (prio[v] - prio[u]) || ((ctx.projEF + c1[u]) - c2[v]) || (u - v);
          ri = cmp < 0 ? heapPop(unclampedHeap, lessUnclamped) : heapPop(clampedHeap, lessClamped);
        } else if (unclampedHeap.length) {
          ri = heapPop(unclampedHeap, lessUnclamped);
        } else if (clampedHeap.length) {
          ri = heapPop(clampedHeap, lessClamped);
        } else if (readyAlap.length) {
          if (ctx.alapDirty) runAlapPass(ctx);
          var bestPos = 0, bestIdx = readyAlap[0], bestSl = slackOfFast(bestIdx);
          for (j = 1; j < readyAlap.length; j++) {
            var cand = readyAlap[j], candSl = slackOfFast(cand);
            var cmpA = (ES[cand] - ES[bestIdx]) || (prio[bestIdx] - prio[cand]) || (candSl - bestSl) || (cand - bestIdx);
            if (cmpA < 0) { bestPos = j; bestIdx = cand; bestSl = candSl; }
          }
          ri = bestIdx;
          readyAlap[bestPos] = readyAlap[readyAlap.length - 1];
          readyAlap.pop();
        }
        if (ri < 0) break;
        state[ri] = 3;
      } else {
        var list = readyList;
        var fromFallback = false;
        if (!list.length) {
          fromFallback = true;
          list = [];
          for (j = 0; j < leaves.length; j++) if (!placed[leaves[j]]) list.push(leaves[j]);
          if (!list.length) break;
        }
        var bestP = 0, bIdx = list[0], bAlap = cType[bIdx] === 1 ? 1 : 0, bSl = LS[bIdx] - ES[bIdx];
        for (j = 1; j < list.length; j++) {
          var cIdx = list[j], cAlap = cType[cIdx] === 1 ? 1 : 0, cSl = LS[cIdx] - ES[cIdx];
          var cmpE = (cAlap - bAlap) || (ES[cIdx] - ES[bIdx]) || (prio[bIdx] - prio[cIdx]) || (cSl - bSl) || (cIdx - bIdx);
          if (cmpE < 0) { bestP = j; bIdx = cIdx; bAlap = cAlap; bSl = cSl; }
        }
        ri = bIdx;
        if (!fromFallback) {
          readyList[bestP] = readyList[readyList.length - 1];
          readyList.pop();
        }
      }

      var t = tasks[ri];
      var work = leafWork[ri];
      var fixed = leafFixed[ri];
      var rEs = ES[ri];
      var alap = cType[ri] === 1;
      var dir = alap ? -1 : 1;
      var maxK = alap ? Math.floor(rEs - (ES0[ri] || 0)) : 520;
      var rel = staticRel[ri];
      if (!rel) {
        var segsR = leafSegments(tasks, durs, ES, EF, ri);
        rel = new Array(segsR.length);
        for (j = 0; j < segsR.length; j++) rel[j] = [segsR[j][0] - rEs, segsR[j][1] - rEs];
      }

      k = 0;
      if (!fixed && work.length) {
        var intSingle = rel.length === 1 && rel[0][0] === 0 && rEs === Math.floor(rEs) && rel[0][1] === Math.floor(rel[0][1]);
        if (intSingle) {
          var len = rel[0][1];
          if (len > 0) {
            while (k <= maxK) {
              var b0i = rEs + dir * k, b1i = b0i + len;
              var failDay = -1;
              for (var wi = 0; wi < work.length; wi++) {
                var aw = work[wi], wri = aw.ri, Uarr = usage[wri], uLen = Uarr.length, units = aw.units;
                var cCap = aw.constCap;
                if (cCap >= 0) {
                  var lim = cCap + 1e-9;
                  if (dir === 1) {
                    for (var di = b1i - 1; di >= b0i; di--) {
                      if ((di < uLen ? Uarr[di] : 0) + units > lim) { failDay = di; break; }
                    }
                  } else {
                    for (var dj = b0i; dj < b1i; dj++) {
                      if ((dj < uLen ? Uarr[dj] : 0) + units > lim) { failDay = dj; break; }
                    }
                  }
                } else {
                  var cArr = ensureFloatBuf(capCaches, wri, b1i, -1), capFn = aw.capOn;
                  if (dir === 1) {
                    for (var di2 = b1i - 1; di2 >= b0i; di2--) {
                      var cap1 = cArr[di2];
                      if (cap1 < 0) { cap1 = capFn(di2); cArr[di2] = cap1; }
                      if ((di2 < uLen ? Uarr[di2] : 0) + units > cap1 + 1e-9) { failDay = di2; break; }
                    }
                  } else {
                    for (var dj2 = b0i; dj2 < b1i; dj2++) {
                      var cap2 = cArr[dj2];
                      if (cap2 < 0) { cap2 = capFn(dj2); cArr[dj2] = cap2; }
                      if ((dj2 < uLen ? Uarr[dj2] : 0) + units > cap2 + 1e-9) { failDay = dj2; break; }
                    }
                  }
                }
                if (failDay >= 0) break;
              }
              if (failDay < 0) break;
              k = dir === 1 ? (failDay - rEs + 1) : (rEs + len - failDay);
            }
          }
        } else {
          while (k <= maxK) {
            var ok = true;
            for (var wj = 0; wj < work.length && ok; wj++) {
              var aw2 = work[wj], wri2 = aw2.ri, Uarr2 = usage[wri2], uLen2 = Uarr2.length, units2 = aw2.units;
              var cCap2 = aw2.constCap, capFn2 = aw2.capOn;
              for (var sj = 0; sj < rel.length && ok; sj++) {
                var b0 = rEs + dir * k + rel[sj][0], b1 = rEs + dir * k + rel[sj][1];
                var dgEnd = Math.ceil(b1);
                var cArr2 = cCap2 >= 0 ? null : ensureFloatBuf(capCaches, wri2, dgEnd, -1);
                for (var dg = Math.floor(b0); dg < dgEnd; dg++) {
                  var frac = Math.min(b1, dg + 1) - Math.max(b0, dg);
                  if (frac <= 0) continue;
                  var cap3 = cCap2 >= 0 ? cCap2 : (dg >= 0 ? cArr2[dg] : capFn2(dg));
                  if (cap3 < 0) { cap3 = capFn2(dg); cArr2[dg] = cap3; }
                  if ((dg >= 0 && dg < uLen2 ? Uarr2[dg] : 0) + units2 * frac > cap3 + 1e-9) { ok = false; break; }
                }
              }
            }
            if (ok) break;
            k++;
          }
        }
      }
      if (k > maxK) k = 0;
      if (k) {
        t.levelDelay = (+t.levelDelay || 0) + k;
        movedSet[t.uid] = true;
      }

      for (j = 0; j < work.length; j++) {
        var aw3 = work[j], wri3 = aw3.ri, units3 = aw3.units;
        for (var sk = 0; sk < rel.length; sk++) {
          var u0 = rEs + dir * k + rel[sk][0], u1 = rEs + dir * k + rel[sk][1];
          var duStart = Math.floor(u0), duEnd = Math.ceil(u1);
          if (duStart >= duEnd) continue;
          var Uarr3 = ensureFloatBuf(usage, wri3, duEnd, 0);
          for (var du = duStart; du < duEnd; du++) {
            var fracU = Math.min(u1, du + 1) - Math.max(u0, du);
            if (fracU > 0 && du >= 0) Uarr3[du] += units3 * fracU;
          }
        }
      }

      placed[ri] = 1;
      placedCount++;

      if (k) {
        if (useFast) {
          if (alap) {
            ctx.alapDirty = true;
          } else {
            var resP = propagateForward(ctx, ri, propHeap, inProp);
            if (resP.sp2Changed) {
              switchToExactList();
            } else if (resP.projEFChanged) {
              flushClamped();
            }
          }
        } else {
          runFullCpm(ctx, false);
        }
      }

      // Unlock successors after propagating any ES changes from ri so their keys are up to date.
      var svR = succs[ri];
      for (j = 0; j < svR.length; j++) {
        var toR = svR[j].to;
        if (--remPreds[toR] === 0 && !placed[toR]) {
          if (useFast) enqueueReadyFast(toR);
          else readyList.push(toR);
        }
      }
    }
  }

  // Serial resource leveling: place tasks one at a time (earliest start, then priority, then least slack)
  // and delay each until every assigned person has capacity on all of its working days.
  // Repeats the pass a few times because as-late-as-possible tasks can slide back into a conflict.
  return function level(p) {
    var i, j;
    for (i = 0; i < p.tasks.length; i++) p.tasks[i].levelDelay = 0;
    var g = buildGraph(p);
    if (!g.leaves.length) return { moved: 0, unresolved: [] };

    var ctx = buildContext(p, g);
    runFullCpm(ctx, false);

    // Precompute work resource indices, capacity caches and per-leaf assignments once across all passes.
    var workResMap = {}, workCapOns = [], workNames = [], workConstCap = [], capCaches = [], workResObjs = [];
    var initDays = Math.max(256, Math.ceil(ctx.projEF) + 64);
    for (i = 0; i < p.resources.length; i++) {
      var res = p.resources[i];
      if (res.kind !== 'Cost' && res.kind !== 'Material') {
        var capFn = ctx.capOnByUid[res.uid];
        workResMap[res.uid] = workCapOns.length;
        workCapOns.push(capFn);
        workNames.push(res.name || '(unnamed)');
        workResObjs.push(res);
        if (capFn._constCap != null) {
          workConstCap.push(capFn._constCap);
          capCaches.push(null);
        } else {
          workConstCap.push(-1);
          var cc = new Float64Array(initDays);
          cc.fill(-1);
          capCaches.push(cc);
        }
      }
    }

    var n = g.n, tasks = p.tasks, leaves = g.leaves, durs = g.durs;
    var leafWork = new Array(n);
    var leafFixed = new Uint8Array(n);
    var prio = new Float64Array(n);
    var staticRel = new Array(n);
    for (i = 0; i < leaves.length; i++) {
      var li = leaves[i], t = tasks[li];
      prio[li] = t.priority;
      leafFixed[li] = (t.actualStart || t.constraint === 'MSO' || t.constraint === 'MFO' || t.percent > 0) ? 1 : 0;
      var w = [];
      for (j = 0; j < t.assignments.length; j++) {
        var a = t.assignments[j], rObj = ctx.resByUid[a.res];
        if (rObj && rObj.kind === 'Work' && a.units <= rObj.maxUnits) {
          var riW = workResMap[a.res];
          w.push({ ri: riW, units: a.units, capOn: workCapOns[riW], constCap: workConstCap[riW] });
        }
      }
      leafWork[li] = w;
      if (!t.actualFinish && durs[li] > 0 && g.allExactFloat) {
        staticRel[li] = relSegments(t, durs[li]);
      }
    }

    ctx.fastMode = !g.hasCycles && g.allExactFloat;
    if (ctx.fastMode) computeTropicalBounds(ctx);

    var moved = {}, left = [];
    var propHeap = [], inProp = new Uint8Array(n);
    for (var pass = 0; pass < 4; pass++) {
      levelPass(p, ctx, moved, workCapOns.length, capCaches, leafWork, leafFixed, prio, staticRel, propHeap, inProp);
      left = findOverResources(p, ctx, workResMap, workCapOns, workConstCap, capCaches, workNames, workResObjs, staticRel);
      if (!left.length) break;
    }
    return { moved: Object.keys(moved).length, unresolved: left };
  };
}
