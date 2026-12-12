'use strict';

const fs = require('fs');
const jsonfile = require('jsonfile');

module.exports = (file, version) => {
  if (!fs.existsSync(file)) return;

  const content = fs.readFileSync(file, 'utf8');
  const lock = JSON.parse(content);
  const root = lock.packages?.[''];
  if (!root || root.version === version) return;

  root.version = version;
  jsonfile.writeFileSync(file, lock, {
    spaces: content.match(/^[ \t]+(?=")/m)?.[0],
    EOL: content.includes('\r\n') ? '\r\n' : '\n',
    finalEOL: content.endsWith('\n'),
  });
};
