import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;

async function fetchToken() {
  const credentials = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({ grant_type: 'client_credentials' })
  });
  const data = await response.json();
  return data.access_token;
}

// We rely on iTunes to grab the raw MP3 preview so we can natively support perfectly hidden Play Buttons on Safari Core algorithms!
async function getITunesPreview(trackName, artistName) {
  try {
    const query = encodeURIComponent(`${trackName} ${artistName}`);
    const res = await fetch(`https://itunes.apple.com/search?term=${query}&entity=song&limit=1`);
    const data = await res.json();
    if (data.results && data.results.length > 0) {
      return data.results[0].previewUrl; // 30-second mp4/m4a audio preview URL
    }
  } catch(e) { }
  return null;
}

async function fetchSongsForYear(year, token) {
  const response = await fetch(`https://api.spotify.com/v1/search?q=year:${year}&type=track`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const data = await response.json();
  
  if (!data.tracks || !data.tracks.items) {
    console.error(`Spotify Search API Error for year ${year}:`, data);
    return [];
  }

  // Sort by popularity to prioritize true Top Hits
  let tracks = data.tracks.items.sort((a, b) => b.popularity - a.popularity);
  
  const finalTracks = [];
  
  for (const t of tracks) {
    if (finalTracks.length >= 10) break; // Limit to Top 10
    
    const trackName = t.name;
    const artistName = t.artists.map(a => a.name).join(', ');
    
    // We MUST grab the raw MP3 URL because Safari explicitly blocks clickjacking the iframe!
    let previewUrl = await getITunesPreview(trackName, t.artists[0].name);
    
    if (previewUrl) {
      finalTracks.push({
        id: t.id,
        name: trackName,
        artist: artistName,
        year: year,
        preview_url: previewUrl
      });
    }
  }
  
  return finalTracks;
}

async function generateDatabase() {
  if (!CLIENT_ID || !CLIENT_SECRET) {
    console.error("Please set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET environment variables.");
    process.exit(1);
  }

  console.log("Fetching top songs per year (1990 - 2023) to construct perfectly hidden raw audio arrays...");
  const allSongs = [];
  
  for (let year = 1990; year <= 2023; year++) {
    console.log(`Fetching year ${year}...`);
    try {
      const songs = await fetchSongsForYear(year, global.token);
      console.log(`  Found ${songs.length} supported Safari preview tracks for ${year}`);
      allSongs.push(...songs);
      
      // Delay to respect API limits
      await new Promise(resolve => setTimeout(resolve, 800));
    } catch (err) {
      console.error(`Error fetching year ${year}`, err);
    }
  }

  const outputDir = path.join(__dirname, 'data');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir);
  }

  const destFile = path.join(outputDir, 'songs.json');
  fs.writeFileSync(destFile, JSON.stringify(allSongs, null, 2));
  console.log(`Successfully saved ${allSongs.length} raw audio playable tracks to ${destFile}`);
}

async function start() {
    global.token = await fetchToken();
    if (!global.token) {
        console.error("Failed to fetch token.");
        process.exit(1);
    }
    await generateDatabase();
}
start();
