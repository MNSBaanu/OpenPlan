# OpenPlan

A free project planner that runs in your browser. Plan with a Gantt chart, the critical path, resources and a budget. No account, no install.

**[Open OpenPlan](https://openplan-xi.vercel.app)**

<a href="https://builtlist.space/products/openplan?utm_source=badge&utm_medium=embed&utm_campaign=listed"><img src="https://builtlist.space/badges/listed-light.png" width="200" alt="Listed on BuiltList"></a>

## Features

- Plan tasks on a Gantt chart, with links, lag and milestones
- See the critical path and the slack on every task
- Set your working week, holidays and currency
- Manage resources, costs and baselines
- Import and export Excel, CSV and Microsoft Project XML
- Edit together in live sessions, end-to-end encrypted
- Works offline after your first visit

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or later.

```bash
git clone https://github.com/MNSBaanu/OpenPlan.git
cd OpenPlan
npm install
npm run dev
```

Then open http://localhost:5173.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the app for development |
| `npm run build` | Build the app into `dist/` |
| `npm test` | Run the unit tests |
| `npm run lint` | Check the code |
| `npm run e2e` | Run the browser tests |

## Documentation

- [Import tasks](docs/import-tasks.md)
- [Keep your work safe](docs/saving.md)
- [Save, export and print](docs/export.md)
- [How dates are calculated](docs/scheduling.md)
- [Track progress](docs/tracking.md)
- [People, costs and leveling](docs/resources.md)
- [Live sessions](docs/live-sessions.md)
- [File format](docs/file-format.md)
- [Host your own copy](docs/deploy.md)
- [Accessibility](.github/ACCESSIBILITY.md)
- [Changelog](docs/CHANGELOG.md)

## Contributing

Contributions are welcome. Read the [contributing guide](.github/CONTRIBUTING.md) first, and follow the [Code of Conduct](.github/CODE_OF_CONDUCT.md). To report a security problem, see the [security policy](.github/SECURITY.md).

See the [contributors list](CONTRIBUTORS.md) for everyone who has helped build OpenPlan.

## License

Made by [MNS Baanu](https://github.com/MNSBaanu). Released under the [MIT License](LICENSE).

OpenPlan is an independent project, not affiliated with Microsoft or ProjectLibre. Microsoft Project and Excel are trademarks of Microsoft, named only to say which file formats OpenPlan supports.
