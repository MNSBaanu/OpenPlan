import OP from '../core';
import type { Project } from '../types';

const M = OP.model;

// [outline level, task name, duration in days (0 = milestone), predecessors by row ID]
type Line = [number, string, number, string?];

export interface Template { id: string; name: string; desc: string; tasks: Line[] }

export const TEMPLATES: Template[] = [
  {
    id: 'fyp', name: 'Final-year project', desc: 'Proposal, research and build, report and submission',
    tasks: [
      [1, 'Proposal', 1], [2, 'Choose topic and supervisor', 5], [2, 'Literature review', 10, '2'], [2, 'Write project proposal', 5, '3'],
      [2, 'Proposal approved', 0, '4'],
      [1, 'Research and build', 1], [2, 'Requirements and design', 10, '5'], [2, 'Build or run experiments', 25, '7'], [2, 'Testing and evaluation', 10, '8'],
      [1, 'Report', 1], [2, 'Write draft report', 15, '9'], [2, 'Supervisor feedback', 5, '11'], [2, 'Final report and presentation', 7, '12'],
      [2, 'Submission', 0, '13']
    ]
  },
  {
    id: 'sprint', name: 'Software sprint', desc: 'Two sprints of design, build and review, then a release',
    tasks: [
      [1, 'Sprint 1', 1], [2, 'Sprint planning', 1], [2, 'Design', 2, '2'], [2, 'Development', 5, '3'], [2, 'Code review and testing', 2, '4'],
      [2, 'Sprint review', 1, '5'],
      [1, 'Sprint 2', 1], [2, 'Sprint planning', 1, '6'], [2, 'Development', 6, '8'], [2, 'Code review and testing', 2, '9'], [2, 'Sprint review', 1, '10'],
      [1, 'Release', 1], [2, 'Release preparation', 2, '11'], [2, 'Deploy to production', 1, '13'], [2, 'Release', 0, '14']
    ]
  },
  {
    id: 'event', name: 'Event', desc: 'Venue, speakers, promotion, logistics and the day itself',
    tasks: [
      [1, 'Planning', 1], [2, 'Set goals and budget', 3], [2, 'Book venue', 5, '2'], [2, 'Confirm speakers or performers', 10, '2'],
      [1, 'Promotion', 1], [2, 'Design promotion materials', 5, '3'], [2, 'Open registration', 10, '6'],
      [1, 'Delivery', 1], [2, 'Arrange catering and equipment', 5, '3'], [2, 'Final run-through', 1, '4, 7, 9'], [2, 'Event day', 0, '10'],
      [2, 'Feedback survey and wrap-up', 3, '11']
    ]
  },
  {
    id: 'research', name: 'Research project', desc: 'Question, ethics, data collection, analysis and paper',
    tasks: [
      [1, 'Preparation', 1], [2, 'Define research question', 5], [2, 'Literature review', 15, '2'], [2, 'Ethics approval', 10, '2'],
      [1, 'Data collection', 1], [2, 'Design survey or instruments', 5, '3'], [2, 'Collect data', 20, '4, 6'],
      [1, 'Analysis and writing', 1], [2, 'Analyse data', 10, '7'], [2, 'Write paper', 15, '9'], [2, 'Submit paper', 0, '10']
    ]
  },
  {
    id: 'launch', name: 'Product launch', desc: 'Strategy, preparation, launch day and the weeks after',
    tasks: [
      [1, 'Strategy', 1], [2, 'Define goals and target audience', 3], [2, 'Set launch budget and date', 2, '2'], [2, 'Plan key messages and channels', 4, '3'],
      [1, 'Preparation', 1], [2, 'Finish and test the product', 10, '3'], [2, 'Create website and promotion content', 8, '4'], [2, 'Train sales and support team', 3, '6'],
      [2, 'Brief press and partners', 4, '7'],
      [1, 'Launch', 1], [2, 'Final go / no-go check', 1, '6, 7, 8'], [2, 'Launch day', 0, '11'], [2, 'Announce on all channels', 1, '12'],
      [1, 'After the launch', 1], [2, 'Collect feedback and sales figures', 10, '13'], [2, 'Fix the most reported problems', 5, '15'], [2, 'Launch review', 2, '16']
    ]
  },
  {
    id: 'wedding', name: 'Wedding', desc: 'Budget, venue, suppliers, invitations, final preparations and the wedding day',
    tasks: [
      [1, 'Budget and guest list', 1],
      [2, 'Agree the budget and priorities', 3],
      [2, 'Draft the guest list', 5, '2'],
      [2, 'Choose preferred dates', 2, '3'],
      [1, 'Venue and date', 1],
      [2, 'Visit and compare venues', 10, '4'],
      [2, 'Book the venue and confirm the date', 3, '6'],
      [2, 'Arrange the ceremony and paperwork', 15, '7'],
      [1, 'Suppliers', 1],
      [2, 'Book catering and plan the menu', 10, '7'],
      [2, 'Book the photographer', 7, '7'],
      [2, 'Book music and flowers', 7, '7'],
      [2, 'Choose outfits and arrange fittings', 20, '7'],
      [1, 'Invitations', 1],
      [2, 'Confirm guest addresses', 5, '3'],
      [2, 'Design and send invitations', 5, '7, 15'],
      [2, 'Collect replies and dietary requirements', 30, '16'],
      [1, 'Final preparations', 1],
      [2, 'Prepare the seating plan', 3, '17'],
      [2, 'Confirm guest numbers and menu', 2, '10, 17'],
      [2, 'Confirm the schedule with suppliers', 2, '8, 11, 12, 19, 20'],
      [2, 'Complete final fittings', 2, '13'],
      [2, 'Rehearse the ceremony', 1, '21, 22'],
      [1, 'The day', 1],
      [2, 'Set up the venue', 1, '23'],
      [2, 'Wedding day', 0, '25']
    ]
  },
  {
    id: 'renovation', name: 'Home renovation', desc: 'Plan and budget, permits, demolition, building work, finishes and moving back in',
    tasks: [
      [1, 'Plan and budget', 1], [2, 'Measure the rooms and sketch the design', 5], [2, 'Set the budget and get quotes', 7, '2'], [2, 'Hire contractors', 5, '3'],
      [1, 'Permits', 1], [2, 'Apply for building permits', 10, '4'], [2, 'Permits approved', 0, '6'],
      [1, 'Demolition', 1], [2, 'Clear the rooms and protect the floors', 2, '7'], [2, 'Demolition and waste removal', 4, '9'],
      [1, 'Building work', 1], [2, 'Structural and framing work', 8, '10'], [2, 'Plumbing and electrical rough-in', 6, '12'], [2, 'Plaster, walls and flooring', 10, '13'],
      [1, 'Finishes and moving in', 1], [2, 'Paint and decorate', 6, '14'], [2, 'Fit the kitchen, bathroom and lights', 5, '14'], [2, 'Snag list and touch-ups', 3, '16, 17'],
      [2, 'Final inspection and sign-off', 0, '18'], [2, 'Move back in', 2, '19']
    ]
  },
  {
    id: 'moving-house', name: 'Moving house', desc: 'Plan and budget, book movers and notify services, pack, moving day and settle in',
    tasks: [
      [1, 'Plan and budget', 1],
      [2, 'Set moving budget and target date', 2],
      [2, 'Sort belongings and declutter', 7, '2'],
      [2, 'Measure rooms and furniture at the new home', 2, '2'],
      [1, 'Book and notify', 1],
      [2, 'Compare quotes and book movers', 5, '2'],
      [2, 'Reserve parking or lift access', 2, '6'],
      [2, 'Notify utilities, internet and banks', 3, '6'],
      [2, 'Set up mail forwarding', 2, '8'],
      [1, 'Pack', 1],
      [2, 'Buy boxes and packing supplies', 2, '3'],
      [2, 'Pack non-essential rooms', 7, '11'],
      [2, 'Pack kitchen and essentials box', 2, '12'],
      [1, 'Moving day', 1],
      [2, 'Keys collected', 0, '4, 7'],
      [2, 'Load, move and unload', 1, '9, 13, 15'],
      [2, 'Moving day', 0, '16'],
      [2, 'Final clean and meter readings at old home', 1, '16'],
      [1, 'Settle in', 1],
      [2, 'Unpack essentials and assemble beds', 2, '17'],
      [2, 'Unpack remaining rooms', 5, '20'],
      [2, 'Update address records and register locally', 3, '18, 20']
    ]
  }
];

export function fromTemplate(t: Template, startDate?: string): Project {
  let p = M.blank();
  p.name = t.name;
  if (startDate) p.start = startDate;
  t.tasks.forEach(([level, name, duration]) => p.tasks.push(M.newTask(p, { name, level, duration, milestone: duration === 0 })));
  t.tasks.forEach(([, , , preds], i) => { if (preds) p.tasks[i].preds = M.parsePreds(p, preds, p.tasks[i].uid).preds; });
  p = M.normalize(p);
  return p;
}
