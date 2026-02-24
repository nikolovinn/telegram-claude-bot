const TelegramBot = require('node-telegram-bot-api');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

if (!TOKEN || !CHAT_ID) {
  console.error('Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID env vars');
  process.exit(1);
}

const bot = new TelegramBot(TOKEN, { polling: true });

bot.on('message', (msg) => {
  if (msg.chat.id.toString() !== CHAT_ID) return;

  const text = msg.text;
  if (!text) return;

  let dir = path.join(process.env.HOME, 'projects');
  let prompt = text;

  const match = text.match(/^(\w[\w-]*):\s*(.+)$/s);
  if (match) {
    dir = path.join(process.env.HOME, 'projects', match[1]);
    prompt = match[2];
  }

  if (!fs.existsSync(dir)) {
    const label = match ? `Project not found: "${match[1]}"` : 'Base projects directory not found';
    bot.sendMessage(CHAT_ID, `❌ ${label}\nDirectory ${dir} does not exist.`).catch(console.error);
    return;
  }

  const safe = prompt.replace(/[^a-zA-Z0-9 .,!?#\-_:;/()]/g, '');

  if (!safe.trim()) {
    bot.sendMessage(CHAT_ID, '❌ Empty or invalid prompt. Only letters, numbers, and basic punctuation are allowed.').catch(console.error);
    return;
  }

  bot.sendMessage(CHAT_ID, '⏳ Running...').catch(console.error);

  const cmd = `cd "${dir}" && claude -p "${safe}" --max-turns 20 --allowedTools "Edit,Write,Bash" < /dev/null 2>&1`;

  exec(cmd, {
    maxBuffer: 1024 * 1024 * 10,
    timeout: 600000,
    shell: '/bin/bash',
    env: Object.fromEntries(Object.entries({ ...process.env, HOME: '/root', PATH: process.env.PATH + ':/usr/bin:/usr/local/bin' }).filter(([k]) => k !== 'CLAUDECODE' && k !== 'CLAUDE_CODE_ENTRY_CHILD')),
  }, (err, stdout, stderr) => {
    let response = '';
    if (err) {
      if (err.killed) response += '⚠️ Command timed out after 10 minutes\n';
      else if (err.code === 127) response += '⚠️ Claude CLI not found\n';
      else if (err.code === 126 || err.code === 'EACCES') response += '⚠️ Permission denied\n';
    }
    if (stdout) response += stdout;
    if (stderr) response += stderr;
    if (!response && err) response = err.message;
    if (!response) response = 'No output';

    const chunks = response.match(/.{1,4000}/gs) || ['No output'];
    chunks.forEach((chunk) => {
      bot.sendMessage(CHAT_ID, chunk).catch(console.error);
    });
  });
});

console.log('🤖 Bot is running...');
