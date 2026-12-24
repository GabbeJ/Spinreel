import { Decade, Genre, MusicVideo } from '../types/music';

export const GENRES: Genre[] = [
  'Pop',
  'Rock',
  'Electronic',
  'Hip-Hop & R&B',
  'Indie & Alt',
  'Funk & Soul',
  'Hot Girls',
];

export const DECADES: Decade[] = ['70s', '80s', '90s', '2000s', '2010s', '2020s'];

export function yearToDecade(year: number): Decade {
  if (year < 1980) return '70s';
  if (year < 1990) return '80s';
  if (year < 2000) return '90s';
  if (year < 2010) return '2000s';
  if (year < 2020) return '2010s';
  return '2020s';
}

export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Bare 11-character YouTube ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const normalized = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const candidate = url.pathname.split('/').filter(Boolean)[0];
      return candidate && /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const segments = url.pathname.split('/').filter(Boolean);
      if (
        segments.length >= 2 &&
        (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live')
      ) {
        const candidate = segments[1];
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export const CURATED_VIDEOS: MusicVideo[] = [
  // 70s
  { id: 'fJ9rUzIMcZQ', title: 'Bohemian Rhapsody', artist: 'Queen', genre: 'Rock', year: 1975, decade: '70s', duration: '5:59', director: 'Bruce Gowers' },
  { id: 'Gs069dndIYk', title: 'September', artist: 'Earth, Wind & Fire', genre: 'Funk & Soul', year: 1978, decade: '70s', duration: '3:35' },
  { id: 'I_izvFuPJEg', title: "Stayin' Alive", artist: 'Bee Gees', genre: 'Funk & Soul', year: 1977, decade: '70s', duration: '4:09' },
  { id: '04854XqcfCY', title: 'We Are The Champions', artist: 'Queen', genre: 'Rock', year: 1977, decade: '70s', duration: '3:10' },
  { id: 'YR5ApYxkU-U', title: 'Another Brick In The Wall, Pt. 2', artist: 'Pink Floyd', genre: 'Rock', year: 1979, decade: '70s', duration: '3:20', director: 'Alan Parker' },

  // 80s
  { id: 'djV11Xbc914', title: 'Take On Me', artist: 'a-ha', genre: 'Pop', year: 1985, decade: '80s', duration: '4:03', director: 'Steve Barron' },
  { id: 'Zi_XLOBDo_Y', title: 'Billie Jean', artist: 'Michael Jackson', genre: 'Pop', year: 1983, decade: '80s', duration: '4:55', director: 'Steve Barron' },
  { id: 'sOnqjkJTMaA', title: 'Thriller', artist: 'Michael Jackson', genre: 'Pop', year: 1983, decade: '80s', duration: '13:42', director: 'John Landis' },
  { id: 'oRdxUFDoQe0', title: 'Beat It', artist: 'Michael Jackson', genre: 'Pop', year: 1983, decade: '80s', duration: '4:59', director: 'Bob Giraldi' },
  { id: 'h_D3VFfhvs4', title: 'Smooth Criminal', artist: 'Michael Jackson', genre: 'Pop', year: 1988, decade: '80s', duration: '9:25', director: 'Colin Chilvers' },
  { id: 'dQw4w9WgXcQ', title: 'Never Gonna Give You Up', artist: 'Rick Astley', genre: 'Pop', year: 1987, decade: '80s', duration: '3:32', director: 'Simon West' },
  { id: 'aGCdLKXNF3w', title: 'Everybody Wants To Rule The World', artist: 'Tears For Fears', genre: 'Pop', year: 1985, decade: '80s', duration: '4:13', director: 'Nigel Dick' },
  { id: 'PIb6AZdTr-A', title: 'Girls Just Want To Have Fun', artist: 'Cyndi Lauper', genre: 'Pop', year: 1983, decade: '80s', duration: '4:26', director: 'Edd Griles' },
  { id: 'qeMFqkcPYcg', title: 'Sweet Dreams (Are Made Of This)', artist: 'Eurythmics', genre: 'Electronic', year: 1983, decade: '80s', duration: '3:34', director: 'Chris Ashbrook' },
  { id: 'pAgnJDJN4VA', title: 'Back In Black', artist: 'AC/DC', genre: 'Rock', year: 1980, decade: '80s', duration: '4:14' },
  { id: 'Lo2qQmj0_h4', title: 'You Shook Me All Night Long', artist: 'AC/DC', genre: 'Rock', year: 1980, decade: '80s', duration: '3:28' },
  { id: '1w7OgIMMRc4', title: "Sweet Child O' Mine", artist: "Guns N' Roses", genre: 'Rock', year: 1988, decade: '80s', duration: '5:03', director: 'Nigel Dick' },
  { id: 'Rbm6GXllBiw', title: 'Paradise City', artist: "Guns N' Roses", genre: 'Rock', year: 1988, decade: '80s', duration: '6:48' },
  { id: 'lDK9QqIzhwk', title: "Livin' On A Prayer", artist: 'Bon Jovi', genre: 'Rock', year: 1986, decade: '80s', duration: '4:09', director: 'Wayne Isham' },
  { id: 'FTQbiNvZqaY', title: 'Africa', artist: 'Toto', genre: 'Rock', year: 1982, decade: '80s', duration: '4:31', director: 'Steve Barron' },
  { id: 'btPJPFnesV4', title: 'Eye Of The Tiger', artist: 'Survivor', genre: 'Rock', year: 1982, decade: '80s', duration: '4:04' },
  { id: 'rY0WxgSXdEE', title: 'Another One Bites the Dust', artist: 'Queen', genre: 'Funk & Soul', year: 1980, decade: '80s', duration: '3:42' },
  { id: 'd-diB65scQU', title: "Don't Worry Be Happy", artist: 'Bobby McFerrin', genre: 'Funk & Soul', year: 1988, decade: '80s', duration: '3:51' },

  // 90s
  { id: 'hTWKbfoikeg', title: 'Smells Like Teen Spirit', artist: 'Nirvana', genre: 'Rock', year: 1991, decade: '90s', duration: '4:38', director: 'Samuel Bayer' },
  { id: 'vabnZ9-ex7o', title: 'Come As You Are', artist: 'Nirvana', genre: 'Rock', year: 1992, decade: '90s', duration: '3:44', director: 'Kevin Kerslake' },
  { id: '6Ejga4kJUts', title: 'Zombie', artist: 'The Cranberries', genre: 'Rock', year: 1994, decade: '90s', duration: '5:07', director: 'Samuel Bayer' },
  { id: 'CD-E-LDc384', title: 'Enter Sandman', artist: 'Metallica', genre: 'Rock', year: 1991, decade: '90s', duration: '5:30', director: 'Wayne Isham' },
  { id: 'tAGnKpE4NCI', title: 'Nothing Else Matters', artist: 'Metallica', genre: 'Rock', year: 1992, decade: '90s', duration: '6:26' },
  { id: '8SbUC-UaAxE', title: 'November Rain', artist: "Guns N' Roses", genre: 'Rock', year: 1992, decade: '90s', duration: '9:16', director: 'Andy Morahan' },
  { id: 'v2AC41dglnM', title: 'Thunderstruck', artist: 'AC/DC', genre: 'Rock', year: 1990, decade: '90s', duration: '4:52' },
  { id: 'L93-7vRfxNs', title: 'Around the World', artist: 'Daft Punk', genre: 'Electronic', year: 1997, decade: '90s', duration: '4:01', director: 'Michel Gondry' },
  { id: 'HEXWRTEbj1I', title: 'What Is Love', artist: 'Haddaway', genre: 'Electronic', year: 1993, decade: '90s', duration: '4:00' },
  { id: '_CL6n0FJZpk', title: 'Still D.R.E. ft. Snoop Dogg', artist: 'Dr. Dre', genre: 'Hip-Hop & R&B', year: 1999, decade: '90s', duration: '4:51', director: 'Hype Williams' },
  { id: '1lyu1KKwC74', title: 'Bitter Sweet Symphony', artist: 'The Verve', genre: 'Indie & Alt', year: 1997, decade: '90s', duration: '4:35', director: 'Walter Stern' },
  { id: 'bx1Bh8ZvH84', title: 'Wonderwall', artist: 'Oasis', genre: 'Indie & Alt', year: 1995, decade: '90s', duration: '4:39', director: 'Nigel Dick' },
  { id: 'XFkzRNyygfk', title: 'Creep', artist: 'Radiohead', genre: 'Indie & Alt', year: 1993, decade: '90s', duration: '3:57' },
  { id: '1uYWYWPc9HU', title: 'Karma Police', artist: 'Radiohead', genre: 'Indie & Alt', year: 1997, decade: '90s', duration: '4:24', director: 'Jonathan Glazer' },
  { id: '4fndeDfaWCg', title: 'I Want It That Way', artist: 'Backstreet Boys', genre: 'Pop', year: 1999, decade: '90s', duration: '3:39', director: 'Wayne Isham' },
  { id: 'gJLIiF15wjQ', title: 'Wannabe', artist: 'Spice Girls', genre: 'Pop', year: 1996, decade: '90s', duration: '3:56', director: 'Jhoan Camitz' },
  { id: 'C-u5WLJ9Yk4', title: '...Baby One More Time', artist: 'Britney Spears', genre: 'Pop', year: 1998, decade: '90s', duration: '3:57', director: 'Nigel Dick' },

  // 2000s
  { id: 'FGBhQbmPwH8', title: 'One More Time', artist: 'Daft Punk', genre: 'Electronic', year: 2000, decade: '2000s', duration: '5:21', director: 'Kazuhisa Takenouchi' },
  { id: 'HyHNuVaZJ-k', title: 'Feel Good Inc.', artist: 'Gorillaz', genre: 'Indie & Alt', year: 2005, decade: '2000s', duration: '4:13', director: 'Jamie Hewlett & Pete Candeland' },
  { id: '1V_xRb0x9aw', title: 'Clint Eastwood', artist: 'Gorillaz', genre: 'Indie & Alt', year: 2001, decade: '2000s', duration: '4:28', director: 'Jamie Hewlett & Pete Candeland' },
  { id: 'PWgvGjAhvIw', title: 'Hey Ya!', artist: 'OutKast', genre: 'Hip-Hop & R&B', year: 2003, decade: '2000s', duration: '5:03', director: 'Bryan Barber' },
  { id: 'eJO5HU_7_1w', title: 'The Real Slim Shady', artist: 'Eminem', genre: 'Hip-Hop & R&B', year: 2000, decade: '2000s', duration: '4:29', director: 'Dr. Dre & Philip Atwell' },
  { id: 'YVkUvmDQ3HY', title: 'Without Me', artist: 'Eminem', genre: 'Hip-Hop & R&B', year: 2002, decade: '2000s', duration: '4:57', director: 'Joseph Kahn' },
  { id: 'QZXc39hT8t4', title: 'The Next Episode ft. Snoop Dogg', artist: 'Dr. Dre', genre: 'Hip-Hop & R&B', year: 2000, decade: '2000s', duration: '3:26', director: 'Paul Hunter' },
  { id: '5qm8PH4xAss', title: 'In Da Club', artist: '50 Cent', genre: 'Hip-Hop & R&B', year: 2003, decade: '2000s', duration: '4:08', director: 'Phillip Atwell' },
  { id: '0J2QdDbelmY', title: 'Seven Nation Army', artist: 'The White Stripes', genre: 'Rock', year: 2003, decade: '2000s', duration: '3:59', director: 'Alex & Martin' },
  { id: 'eVTXPUF4Oz4', title: 'In The End', artist: 'Linkin Park', genre: 'Rock', year: 2001, decade: '2000s', duration: '3:38', director: 'Nathan Cox & Joe Hahn' },
  { id: 'kXYiU_JCYtU', title: 'Numb', artist: 'Linkin Park', genre: 'Rock', year: 2003, decade: '2000s', duration: '3:06', director: 'Joe Hahn' },
  { id: 'YlUKcNNmywk', title: 'Californication', artist: 'Red Hot Chili Peppers', genre: 'Rock', year: 2000, decade: '2000s', duration: '5:21', director: 'Jonathan Dayton & Valerie Faris' },
  { id: 'CSvFpBOe8eY', title: 'Chop Suey!', artist: 'System Of A Down', genre: 'Rock', year: 2001, decade: '2000s', duration: '3:27', director: 'Marcos Siega' },
  { id: '3YxaaGgTQYM', title: 'Bring Me To Life', artist: 'Evanescence', genre: 'Rock', year: 2003, decade: '2000s', duration: '4:13', director: 'Philipp Stölzl' },
  { id: '8AHCfZTRGiI', title: 'Hurt', artist: 'Johnny Cash', genre: 'Rock', year: 2002, decade: '2000s', duration: '3:50', director: 'Mark Romanek' },
  { id: 'gGdGFtwCNBE', title: 'Mr. Brightside', artist: 'The Killers', genre: 'Indie & Alt', year: 2004, decade: '2000s', duration: '3:47', director: 'Sophie Muller' },
  { id: 'dvgZkm1xWPE', title: 'Viva La Vida', artist: 'Coldplay', genre: 'Indie & Alt', year: 2008, decade: '2000s', duration: '4:02', director: 'Hype Williams' },
  { id: 'RB-RcX5DS5A', title: 'The Scientist', artist: 'Coldplay', genre: 'Indie & Alt', year: 2002, decade: '2000s', duration: '4:26', director: 'Jamie Thraves' },
  { id: 'fe4EK4HSPkI', title: 'Kids', artist: 'MGMT', genre: 'Indie & Alt', year: 2008, decade: '2000s', duration: '5:10', director: 'Ray Tintori' },
  { id: 'MmZexg8sxyk', title: 'Electric Feel', artist: 'MGMT', genre: 'Indie & Alt', year: 2008, decade: '2000s', duration: '3:53', director: 'Ray Tintori' },
  { id: 'LOZuxwVk7TU', title: 'Toxic', artist: 'Britney Spears', genre: 'Pop', year: 2004, decade: '2000s', duration: '3:31', director: 'Joseph Kahn' },
  { id: 'qrO4YZeyl0I', title: 'Bad Romance', artist: 'Lady Gaga', genre: 'Pop', year: 2009, decade: '2000s', duration: '5:08', director: 'Francis Lawrence' },
  { id: 'bESGLojNYSo', title: 'Poker Face', artist: 'Lady Gaga', genre: 'Pop', year: 2009, decade: '2000s', duration: '3:35', director: 'Ray Kay' },

  // 2010s
  { id: 'bpOSxM0rNPM', title: 'Do I Wanna Know?', artist: 'Arctic Monkeys', genre: 'Indie & Alt', year: 2013, decade: '2010s', duration: '4:25', director: 'David Wilson' },
  { id: 'VQH8ZTgna3Q', title: 'R U Mine?', artist: 'Arctic Monkeys', genre: 'Indie & Alt', year: 2012, decade: '2010s', duration: '3:43' },
  { id: 'sFMRqxCexDk', title: 'The Less I Know The Better', artist: 'Tame Impala', genre: 'Indie & Alt', year: 2015, decade: '2010s', duration: '4:50', director: 'Canada' },
  { id: 'pFptt7Cargc', title: 'Let It Happen', artist: 'Tame Impala', genre: 'Indie & Alt', year: 2015, decade: '2010s', duration: '4:16', director: 'David Wilson' },
  { id: '8UVNT4wvIGY', title: 'Somebody That I Used To Know', artist: 'Gotye ft. Kimbra', genre: 'Indie & Alt', year: 2011, decade: '2010s', duration: '4:04', director: 'Natasha Pincus' },
  { id: 'SDTZ7iX4vTQ', title: 'Pumped Up Kicks', artist: 'Foster The People', genre: 'Indie & Alt', year: 2011, decade: '2010s', duration: '4:15' },
  { id: 'pXRviuL6vMY', title: 'Stressed Out', artist: 'twenty one pilots', genre: 'Indie & Alt', year: 2015, decade: '2010s', duration: '3:45' },
  { id: 'MV_3Dpw-BRY', title: 'Nightcall', artist: 'Kavinsky', genre: 'Electronic', year: 2010, decade: '2010s', duration: '4:17', director: 'Olivier Agostini' },
  { id: '5NV6Rdv1a3I', title: 'Get Lucky ft. Pharrell Williams', artist: 'Daft Punk', genre: 'Electronic', year: 2013, decade: '2010s', duration: '4:08' },
  { id: 'IcrbM1l_BoI', title: 'Wake Me Up', artist: 'Avicii', genre: 'Electronic', year: 2013, decade: '2010s', duration: '4:32', director: 'Mark Seliger' },
  { id: '_ovdm2yX4MA', title: 'Levels', artist: 'Avicii', genre: 'Electronic', year: 2011, decade: '2010s', duration: '3:18', director: 'Petro' },
  { id: '60ItHLz5WEA', title: 'Faded', artist: 'Alan Walker', genre: 'Electronic', year: 2015, decade: '2010s', duration: '3:32', director: 'Rikkard & Tobias Häggbom' },
  { id: '34Na4j8AVgA', title: 'Starboy ft. Daft Punk', artist: 'The Weeknd', genre: 'Electronic', year: 2016, decade: '2010s', duration: '4:33', director: 'Grant Singer' },
  { id: 'tvTRZJ-4EyI', title: 'HUMBLE.', artist: 'Kendrick Lamar', genre: 'Hip-Hop & R&B', year: 2017, decade: '2010s', duration: '3:03', director: 'Dave Meyers & The Little Homies' },
  { id: 'VYOjWnS4cMY', title: 'This Is America', artist: 'Childish Gambino', genre: 'Hip-Hop & R&B', year: 2018, decade: '2010s', duration: '4:04', director: 'Hiro Murai' },
  { id: 'uxpDa-c-4Mc', title: 'Hotline Bling', artist: 'Drake', genre: 'Hip-Hop & R&B', year: 2015, decade: '2010s', duration: '4:55', director: 'Director X' },
  { id: '6ONRf7h3Mdk', title: 'SICKO MODE ft. Drake', artist: 'Travis Scott', genre: 'Hip-Hop & R&B', year: 2018, decade: '2010s', duration: '5:22', director: 'Dave Meyers' },
  { id: 'ApXoWvfEYVU', title: 'Sunflower', artist: 'Post Malone & Swae Lee', genre: 'Hip-Hop & R&B', year: 2018, decade: '2010s', duration: '2:41' },
  { id: 'OPf0YbXqDm0', title: 'Uptown Funk ft. Bruno Mars', artist: 'Mark Ronson', genre: 'Funk & Soul', year: 2014, decade: '2010s', duration: '4:30', director: 'Bruno Mars & Cameron Duddy' },
  { id: 'rYEDA3JcQqw', title: 'Rolling in the Deep', artist: 'Adele', genre: 'Funk & Soul', year: 2010, decade: '2010s', duration: '3:53', director: 'Sam Brown' },
  { id: 'YQHsXMglC9A', title: 'Hello', artist: 'Adele', genre: 'Funk & Soul', year: 2015, decade: '2010s', duration: '6:06', director: 'Xavier Dolan' },
  { id: '4NRXx6U8ABQ', title: 'Blinding Lights', artist: 'The Weeknd', genre: 'Pop', year: 2019, decade: '2010s', duration: '4:22', director: 'Anton Tammi' },
  { id: 'DyDfgMOUjCI', title: 'bad guy', artist: 'Billie Eilish', genre: 'Pop', year: 2019, decade: '2010s', duration: '3:25', director: 'Dave Meyers' },
  { id: 'oygrmJFKYZY', title: "Don't Start Now", artist: 'Dua Lipa', genre: 'Pop', year: 2019, decade: '2010s', duration: '3:01', director: 'Nabil' },
  { id: 'e-ORhEE9VVg', title: 'Blank Space', artist: 'Taylor Swift', genre: 'Pop', year: 2014, decade: '2010s', duration: '4:32', director: 'Joseph Kahn' },
  { id: '7wtfhZwyrcc', title: 'Believer', artist: 'Imagine Dragons', genre: 'Rock', year: 2017, decade: '2010s', duration: '3:36', director: 'Matt Eastin' },

  // 2020s
  { id: 'adLGHcj_fmA', title: 'Leave the Door Open', artist: 'Bruno Mars, Anderson .Paak, Silk Sonic', genre: 'Funk & Soul', year: 2021, decade: '2020s', duration: '4:08', director: 'Bruno Mars & Florent Déchard' },
  { id: 'H5v3kku4y6Q', title: 'As It Was', artist: 'Harry Styles', genre: 'Pop', year: 2022, decade: '2020s', duration: '2:45', director: 'Tanu Muino' },
  { id: 'XXYlFuWEuKI', title: 'Save Your Tears', artist: 'The Weeknd', genre: 'Pop', year: 2020, decade: '2020s', duration: '4:08', director: 'Cliqua' },
  { id: 'TUVcZfQe-Kw', title: 'Levitating ft. DaBaby', artist: 'Dua Lipa', genre: 'Pop', year: 2020, decade: '2020s', duration: '3:50', director: 'Warren Fu' },
  { id: 'tQ0yjYUFKAE', title: 'Peaches ft. Daniel Caesar, Giveon', artist: 'Justin Bieber', genre: 'Hip-Hop & R&B', year: 2021, decade: '2020s', duration: '3:17', director: 'Colin Tilley' },
];

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
