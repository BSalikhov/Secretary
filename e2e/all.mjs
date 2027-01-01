// Runs every scenario side by side, each with its own server.
import { spawn } from 'node:child_process'

const names = ['planner', 'prayer', 'fasting', 'books', 'fantasy', 'family', 'quran']
const codes = await Promise.all(names.map((name, i) => new Promise(done => {
  spawn(process.execPath, [`e2e/${name}.mjs`], { stdio: 'inherit', env: { ...process.env, PORT: String(8796 + i) } }).on('exit', done)
})))
process.exitCode = codes.some(c => c !== 0) ? 1 : 0
