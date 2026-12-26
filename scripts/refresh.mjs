// Run from the repository root with Node 22. Optional arguments select individual groups.
import {readFile, writeFile, rename, rm} from 'node:fs/promises';
import {setTimeout as sleep} from 'node:timers/promises';
import {resolve} from 'node:path';

const dataDir = resolve('site/data');
const file = name => resolve(dataDir, name + '.json');
const read = async name => JSON.parse(await readFile(file(name), 'utf8'));
const [circles, photos, snapshot] = await Promise.all(['circles', 'd2-cos', 'updates'].map(read));
if (!Number.isSafeInteger(snapshot.revision) || !snapshot.sources || !snapshot.extras) {
  throw new Error('Invalid current snapshot. Refusing to overwrite.');
}

// The four D3 groups and the separate D2 photo group use distinct seats.
// Never normalize case or kana.
const groups = {
  'east123-d3': ['東', 3907, /^[ァ-ヺ]/u],
  'east7-d3': ['東', 1777, /^[A-Z]/],
  'west12-d3': ['西', 2662, /^[ぁ-ゖ]/u],
  'south12-d3': ['南', 1713, /^[a-z]/],
  'west12-d2': ['西', 1279, /^[ぁ-ゖ]/u],
};
const args = process.argv.slice(2);
const requested = args.length ? [...new Set(args)] : Object.keys(groups);
if (!requested.every(group => Object.hasOwn(groups, group))) throw new Error('Unknown C109 group');

const expected = {};
if (Object.keys(circles).length !== 10059 || Object.keys(photos).length !== 1279) {
  throw new Error('Incomplete local catalogue');
}
for (const [name, [, count, block]] of Object.entries(groups)) {
  const catalogue = name.endsWith('-d2') ? photos : circles;
  const seats = new Map(Object.entries(catalogue).filter(([label]) => block.test(label)));
  const uids = [...seats.values()].map(c => String(c.uid));
  if (seats.size !== count || new Set(uids).size !== count || uids.some(id => !/^\d+$/.test(id))) {
    throw new Error(name + ': local UID index mismatch');
  }
  expected[name] = seats;
}

// The original domain stopped resolving in December 2026. Do not contact a
// potentially reassigned domain or advance the timestamp on cached data.
const configured = process.env.C109_GALLERY_BASE?.trim();
if (!configured) {
  for (const name of requested) {
    const saved = snapshot.sources[name];
    if (saved?.count !== expected[name].size || !saved.data) {
      throw new Error(name + ': incomplete saved gallery');
    }
    for (const [label, item] of Object.entries(saved.data)) {
      if (String(expected[name].get(label)?.uid) !== item.uid) {
        throw new Error(name + ': unknown booth in saved gallery');
      }
    }
  }
  console.log('No verified remote gallery configured. Checked the saved index without changing its date.');
  process.exit(0);
}
const gallery = new URL(configured.endsWith('/') ? configured : configured + '/');
if (gallery.protocol !== 'https:' || gallery.username || gallery.password || gallery.search || gallery.hash) {
  throw new Error('C109_GALLERY_BASE must be an HTTPS directory URL.');
}

function parseGroup(name, rows) {
  const [hall, count] = groups[name];
  const seats = expected[name];
  const seen = new Set();
  const data = {};
  let menus = 0, works = 0;
  if (!Array.isArray(rows) || rows.length < count) throw new Error('incomplete catalogue');
  for (const row of rows) {
    if (!Array.isArray(row) || typeof row[3] !== 'string' || row[3][0] !== hall) continue;
    const uid = String(row[0]), label = row[3].slice(1), local = seats.get(label);
    // The west12-d2 feed includes W2. Only W1 photo booths belong in this index.
    if (!local) continue;
    if (String(local.uid) !== uid || seen.has(label)) throw new Error('UID or duplicate seat mismatch');
    seen.add(label);
    if (!Number.isInteger(row[5]) || !Array.isArray(row[7]) || !(row[11] === 0 || Array.isArray(row[11]))) {
      throw new Error('catalogue schema mismatch');
    }
    if (local.adult || (row[5] & 2)) {
      data[label] = {uid, blocked: true};
      continue;
    }
    const images = new Set(), pixiv = [];
    for (const [guid, age] of row[11] || []) {
      if (age === 0 && typeof guid === 'string' && /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(guid)) images.add(guid);
    }
    if (!name.endsWith('-d2')) {
      for (const [type, path, age] of row[7]) {
        if (type !== 'p' || age !== 0 || typeof path !== 'string') continue;
        const m = /^img\/(\d{4})\/(\d\d)\/(\d\d)\/(\d\d)\/(\d\d)\/(\d\d)\/(\d+)_p0$/.exec(path);
        if (!m) continue;
        const stamp = Date.UTC(+m[1], m[2]-1, +m[3], m[4]-9, +m[5], +m[6]) / 1000;
        if (stamp > 0) pixiv.push([m[7], stamp]);
        if (pixiv.length === 6) break;
      }
    }
    if (images.size || pixiv.length) {
      const entry = {uid};
      if (images.size) entry.menus = [...images];
      if (pixiv.length) entry.pixiv = pixiv;
      data[label] = entry;
      menus += images.size;
      works += pixiv.length;
    }
  }
  if (seen.size !== count) throw new Error('matched ' + seen.size + '/' + count + ' booths');
  const previous = snapshot.sources[name];
  if (menus < (previous?.menus || 0)*0.6 || works < (previous?.works || 0)*0.6) {
    throw new Error('abnormal decrease in menus or artworks');
  }
  return {count, menus, works, data};
}

async function update(name) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const url = new URL(name + '.json', gallery);
      const response = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'C109Map/1.0 (+https://github.com/amahamiucat526-ops/c109-map)'
        },
        redirect: 'error',
        signal: AbortSignal.timeout(20000),
      });
      if ([401,403,404,429].includes(response.status)) {
        console.warn(name, 'HTTP', response.status, 'using the saved catalogue without retrying');
        return null;
      }
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const result = parseGroup(name, (await response.json()).rows);
      console.log(name, result.count, 'booths,', result.menus, 'menus,', result.works, 'works');
      return result;
    } catch (error) {
      console.warn(name, 'attempt', attempt, error.name, error.message.slice(0, 120));
      if (attempt < 3) await sleep(2000 * attempt);
    }
  }
  console.warn(name, 'kept previous data and check time');
  return null;
}

const checked = new Date().toISOString();
let refreshed = 0;
for (const name of requested) {
  const result = await update(name);
  if (result) {
    snapshot.sources[name] = {checked, ...result};
    refreshed++;
  }
}
if (!refreshed) throw new Error('All requested updates failed. Existing snapshot kept.');
if (!Object.keys(groups).every(name => snapshot.sources[name]?.count === groups[name][1])) {
  throw new Error('Incomplete combined snapshot. Existing snapshot kept.');
}
snapshot.checked = checked;
snapshot.revision += 1;
const destination = file('updates'), temporary = destination + '.' + process.pid + '.tmp';
try {
  await writeFile(temporary, JSON.stringify(snapshot) + '\n', {flag:'wx'});
  await rename(temporary, destination);
} finally {
  await rm(temporary, {force:true});
}
console.log('Saved revision', snapshot.revision, 'with', refreshed, '/', requested.length, 'groups refreshed.');
