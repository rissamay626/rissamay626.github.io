import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';

export function parseGoogleSheetCSV(csvText, tabName = '') {
  const lines = csvText.split(/\r?\n/).filter(line => line.trim());
  if (lines.length === 0) return [];

  function splitLine(line) {
    const result = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (c === ',' && !inQuotes) {
        result.push(cur.trim());
        cur = '';
      } else {
        cur += c;
      }
    }
    result.push(cur.trim());
    return result;
  }

  const headers = splitLine(lines[0]);
  
  const findHeaderIndex = (keyNames) => {
    return headers.findIndex(h => 
      keyNames.some(k => h.toLowerCase().trim() === k.toLowerCase().trim())
    );
  };

  const locIdx = findHeaderIndex(['Location']);
  const zipIdx = findHeaderIndex(['Zip Code', 'ZipCode', 'Zip']);
  const phoneIdx = findHeaderIndex(['Phone Number', 'Phone']);
  const bookingIdx = findHeaderIndex(['Moego Booking Link', 'Booking Link', 'Link', 'URL']);
  const cityIdx = findHeaderIndex(['City']);
  const stateIdx = findHeaderIndex(['State']);
  const latIdx = findHeaderIndex(['Latitude', 'Lat']);
  const lngIdx = findHeaderIndex(['Longitude', 'Lng', 'Long']);
  const notesIdx = findHeaderIndex(['Important Notes', 'Notes']);

  const items = [];

  for (let i = 1; i < lines.length; i++) {
    const values = splitLine(lines[i]);
    if (values.length < 2) continue;

    let zip = (values[zipIdx >= 0 ? zipIdx : 1] || '').trim();
    zip = zip.replace(/[^\d]/g, '');
    if (zip.length > 0 && zip.length < 5) {
      zip = zip.padStart(5, '0');
    }

    if (!zip || zip.length !== 5) continue;

    let location = (values[locIdx >= 0 ? locIdx : 0] || tabName || 'Service Location').trim();
    if (!location && tabName) location = tabName;

    const phone = (values[phoneIdx >= 0 ? phoneIdx : 2] || '').trim();
    const bookingUrl = (values[bookingIdx >= 0 ? bookingIdx : 3] || '').trim();
    const rawCity = (values[cityIdx >= 0 ? cityIdx : 4] || '').trim();
    const rawState = (values[stateIdx >= 0 ? stateIdx : 5] || '').trim();

    // Clean location / city / state
    let city = rawCity;
    let state = rawState;
    if (!city || !state) {
      const parts = location.split(',').map(s => s.trim());
      if (parts.length >= 2) {
        if (!city) city = parts[0];
        if (!state) state = parts[1];
      } else {
        if (!city) city = location;
      }
    }

    const lat = parseFloat(values[latIdx >= 0 ? latIdx : 6]) || null;
    const lng = parseFloat(values[lngIdx >= 0 ? lngIdx : 7]) || null;
    const notes = (values[notesIdx >= 0 ? notesIdx : 9] || '').trim();

    items.push({
      location,
      zipCode: zip,
      phone,
      bookingUrl,
      city,
      state,
      lat,
      lng,
      notes
    });
  }

  return items;
}

async function generate() {
  console.log("Fetching Google Sheet workbook HTML...");
  const url = "https://docs.google.com/spreadsheets/d/1nKQdRtTJEI3QxD8H8nwDwTN96wK_wISb0ziidXGdEi4/edit?usp=sharing";
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
  });
  const text = await res.text();

  const tabs = [];
  const tabRegex = /\[21350203,"\[\d+,\d+,\\?"(\d+)\\?",\[\{\\?"1\\?":\[\[0,0,\\?"([^"\\]+)\\?"/g;
  let m;
  while ((m = tabRegex.exec(text)) !== null) {
    if (!tabs.some(t => t.gid === m[1])) {
      tabs.push({ gid: m[1], name: m[2] });
    }
  }

  const tabRegex2 = /\[21350203,"\[\d+,\d+,"(\d+)",\[\{"1":\[\[0,0,"([^"]+)"/g;
  while ((m = tabRegex2.exec(text)) !== null) {
    if (!tabs.some(t => t.gid === m[1])) {
      tabs.push({ gid: m[1], name: m[2] });
    }
  }

  const gidMatches = [...text.matchAll(/gid=(\d+)/g)].map(m => m[1]);
  for (const gid of gidMatches) {
    if (!tabs.some(t => t.gid === gid)) {
      tabs.push({ gid, name: `Tab ${gid}` });
    }
  }

  console.log(`Discovered ${tabs.length} tabs in workbook.`);

  const allServiceAreas = [];
  const seenZipLocationKeys = new Set();

  for (const t of tabs) {
    if (t.name === 'Sheet74' || t.name.startsWith('Sheet') || t.name === 'Breeds 2') continue;
    try {
      const csvUrl = `https://docs.google.com/spreadsheets/d/1nKQdRtTJEI3QxD8H8nwDwTN96wK_wISb0ziidXGdEi4/export?format=csv&gid=${t.gid}`;
      const csvRes = await fetch(csvUrl);
      if (!csvRes.ok) continue;
      const csvText = await csvRes.text();
      const items = parseGoogleSheetCSV(csvText, t.name);
      
      let added = 0;
      for (const item of items) {
        const key = `${item.zipCode}-${item.location}`;
        if (!seenZipLocationKeys.has(key)) {
          seenZipLocationKeys.add(key);
          allServiceAreas.push(item);
          added++;
        }
      }
      console.log(`Tab "${t.name}" (gid ${t.gid}): parsed ${items.length} items (${added} new).`);
    } catch (e) {
      console.error(`Error loading tab ${t.name}:`, e.message);
    }
  }

  const outputPath = path.resolve('src/data/serviceAreas.json');
  fs.writeFileSync(outputPath, JSON.stringify(allServiceAreas, null, 2));
  console.log(`Successfully generated ${allServiceAreas.length} items in ${outputPath}`);
}

generate().catch(console.error);
