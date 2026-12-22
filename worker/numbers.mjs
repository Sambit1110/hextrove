// Prints how Hextrove is doing. Uses your own Cloudflare login: npm run numbers
// For the copy on this computer: npm run numbers -- --local
import { execFileSync } from 'node:child_process'

const where = process.argv.length > 2 ? process.argv.slice(2) : ['--remote']
const ask = (sql) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'NUMBERS', ...where, '--json', '--command', sql], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })).flatMap((r) => r.results)
const day = (ago) => new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10)

const rows = ask(`SELECT what, sum(n) AS month, sum(CASE WHEN day > '${day(7)}' THEN n ELSE 0 END) AS week FROM counts WHERE day > '${day(30)}' GROUP BY what`)
const of = (what) => rows.find((r) => r.what === what) ?? { week: 0, month: 0 }
const line = (label, r) => console.log(`  ${label.padEnd(34)}${String(r.week).padStart(8)}${String(r.month).padStart(9)}`)

console.log(`\n  ${''.padEnd(34)}${'7 days'.padStart(8)}${'30 days'.padStart(9)}`)
line('Home page opened', of('visit_home'))
line('Team page opened', of('visit_team'))
line('Invite links opened', of('visit_invite'))
line('Hexdrop page opened', of('visit_hexdrop'))
console.log()
line('Rooms started', of('room_started'))
line('Rooms with two or more people', of('room_has_team'))
line('People who joined a room', of('joined'))
line('Agents connected', of('agent_connected'))
line('Question rounds finished', of('questions_finished'))
line('Plans accepted', of('plan_accepted'))
line('GitHub links added', of('repo_added'))
line('Submissions drafted', of('submission_drafted'))
line('Tasks taken over', of('task_taken_over'))
line('Rooms still used near the deadline', of('used_near_deadline'))

const links = rows.filter((r) => r.what.startsWith('from_')).sort((a, b) => b.month - a.month)
if (links.length) { console.log('\n  Links people came from'); for (const r of links) line(r.what.slice(5), r) }

// strangers wrote these, so drop anything that could control the terminal
const plain = (s) => s.replace(/[\p{Cc}\p{Cf}]+/gu, ' ')
const notes = ask('SELECT at, text, reply_to FROM feedback ORDER BY id DESC LIMIT 20')
console.log(notes.length ? '\n  Latest messages' : '\n  No messages yet')
for (const n of notes) console.log(`\n  ${n.at.slice(0, 16).replace('T', ' ')} UTC${n.reply_to ? `, reply to ${plain(n.reply_to)}` : ''}\n  ${plain(n.text)}`)
console.log()
