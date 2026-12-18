// server.js

const WebSocket = require('ws');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Konfigurácia WebSocket a HTTP Servera
const port = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
    if (req.url.startsWith('/health')) {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true }));
        return;
    }

    if (req.url.startsWith('/anticheat_warn.php')) {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true }));
        });
        return;
    }

    if (req.url.startsWith('/get_leaderboard.php')) {
        const topPlayers = [
            { username: "Sebascn", score: 186, avatar: "icons/user_dm.png" },
            { username: "Alex", score: 172, avatar: "icons/user_dm.png" },
            { username: "Peter", score: 155, avatar: "icons/user_dm.png" },
            { username: "Zuzana", score: 140, avatar: "icons/user_dm.png" },
            { username: "Michal", score: 130, avatar: "icons/user_dm.png" },
            { username: "Lucia", score: 120, avatar: "icons/user_dm.png" },
            { username: "Tomas", score: 110, avatar: "icons/user_dm.png" },
            { username: "Martin", score: 95, avatar: "icons/user_dm.png" },
            { username: "Katarina", score: 85, avatar: "icons/user_dm.png" },
            { username: "Patrik", score: 70, avatar: "icons/user_dm.png" }
        ];
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            topPlayers: topPlayers,
            currentUserData: { rank: 1, username: "Sebascn", score: 186, avatar: "icons/user_dm.png" }
        }));
        return;
    }

    if (req.url.startsWith('/get_league_legends.php')) {
        const legends = [
            { username: "Sebascn", trophies: 110, avatar: "icons/user_dm.png" },
            { username: "Alex", trophies: 95, avatar: "icons/user_dm.png" },
            { username: "Peter", trophies: 80, avatar: "icons/user_dm.png" }
        ];
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ legends: legends }));
        return;
    }

    if (req.url.startsWith('/send_contact.php')) {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            let data = {};
            try { data = JSON.parse(body || '{}'); } catch (e) {}
            const type = String(data.subject ?? data.type ?? '').trim();
            const name = String(data.name ?? '').trim();
            const email = String(data.email ?? '').trim();
            const message = String(data.message ?? '').trim();
            const rawConsent = data.consent;
            const consent = rawConsent === true || rawConsent === 1 || rawConsent === '1' || rawConsent === 'true' || rawConsent === 'on' || rawConsent === 'yes';

            res.writeHead(200, { 'Content-Type': 'application/json' });
            if (!type || !name || !email || !message) {
                res.end(JSON.stringify({ success: false, message: "Nie sú vyplnené všetky polia." }));
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                res.end(JSON.stringify({ success: false, message: "Zadajte platnú e-mailovú adresu." }));
                return;
            }
            if (!consent) {
                res.end(JSON.stringify({ success: false, message: "Pre odoslanie správy musíte súhlasiť so spracovaním osobných údajov." }));
                return;
            }
            res.end(JSON.stringify({ success: true, message: "Vaše údaje boli úspešne odoslané." }));
        });
        return;
    }

    // Basic static file server + clean single-segment SPA routes
    const reqUrl = req.url.split('?')[0];
    const normalizedPath = reqUrl.length > 1 ? reqUrl.replace(/\/+$/, '') : reqUrl;
    const spaRoutes = new Set([
        '/',
        '/domov',
        '/profil',
        '/hrac',
        '/priatelia',
        '/statistiky',
        '/nastavenia',
        '/ucet',
        '/prisposobenie',
        '/sukromie',
        '/podpora',
        '/rebricek',
        '/liga',
        '/party',
        '/verejne-miestnosti',
        '/party-cakaren',
        '/party-hra',
        '/party-vysledky',
        '/kviz-pravidla',
        '/kviz',
        '/kviz-vysledky',
        '/duel-pravidla',
        '/duel-hladanie',
        '/duel',
        '/duel-vysledky'
    ]);

    let filePath = spaRoutes.has(normalizedPath) ? './home.html' : ('.' + reqUrl);
    if (filePath === './') {
        filePath = './home.html';
    }

    const extname = String(path.extname(filePath)).toLowerCase();
    const mimeTypes = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpg',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
        '.mp3': 'audio/mpeg',
        '.wav': 'audio/wav',
        '.ogg': 'audio/ogg',
    };

    const contentType = mimeTypes[extname] || 'application/octet-stream';

    // Handle range requests for audio files if requested
    if (extname === '.mp3' || extname === '.wav') {
        fs.stat(filePath, (err, stats) => {
            if (err) {
                res.writeHead(404, { 'Content-Type': 'text/html' });
                res.end('404 Not Found', 'utf-8');
                return;
            }
            const range = req.headers.range;
            if (range) {
                const parts = range.replace(/bytes=/, "").split("-");
                const start = parseInt(parts[0], 10);
                const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;
                const chunksize = (end - start) + 1;
                const file = fs.createReadStream(filePath, { start, end });
                res.writeHead(206, {
                    'Content-Range': `bytes ${start}-${end}/${stats.size}`,
                    'Accept-Ranges': 'bytes',
                    'Content-Length': chunksize,
                    'Content-Type': contentType
                });
                file.pipe(res);
            } else {
                res.writeHead(200, {
                    'Content-Length': stats.size,
                    'Accept-Ranges': 'bytes',
                    'Content-Type': contentType
                });
                fs.createReadStream(filePath).pipe(res);
            }
        });
        return;
    }

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if(error.code == 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/html' });
                res.end('404 Not Found', 'utf-8');
            } else {
                res.writeHead(500);
                res.end('Sorry, check with the site admin for error: '+error.code+' ..\n');
            }
        } else {
            const headers = { 'Content-Type': contentType };
            if (extname === '.html' || extname === '.css' || extname === '.js') {
                headers['Cache-Control'] = 'no-store, no-cache, must-revalidate';
            }
            res.writeHead(200, headers);
            res.end(content, 'utf-8');
        }
    });
});

const wss = new WebSocket.Server({ server });

server.listen(port, '0.0.0.0', () => {
    console.log(`Server (HTTP + WS) listening on http://0.0.0.0:${port}`);
});

// =======================================================
// --- BANKA OTÁZOK ---
// =======================================================

const QUESTIONS_DB = [
    { q: "Ako sa volá najväčšia tepna ľudského tela?", a: ["Aorta", "Vena", "Kapilára", "Pľúcnica"], correct: "Aorta", category: "science", type: "text" },
    { q: "Ktorá farba má najkratšiu vlnovú dĺžku vo viditeľnom spektre?", a: ["Fialová", "Červená", "Zelená", "Žltá"], correct: "Fialová", category: "science", type: "text" },
    { q: "Ktorý slávny film režíroval Alfred Hitchcock?", a: ["Psycho", "Vertigo", "Okno", "Provokácia"], correct: "Psycho", category: "mix", type: "text" },
    { q: "Ako sa volá súbor pravidiel, ktoré spravujú štát?", a: ["Ústava", "Zákon", "Dekrét", "Nariadenie"], correct: "Ústava", category: "mix", type: "text" },
    { q: "Ktorý boh bol v gréckej mytológii vládcom mora?", a: ["Poseidón", "Zeus", "Hádés", "Ares"], correct: "Poseidón", category: "history", type: "text" },
    { q: "Aký je najväčší štát USA podľa rozlohy?", a: ["Aljaška", "Texas", "Kalifornia", "Florida"], correct: "Aljaška", category: "geography", type: "text" },
    { q: "Ako sa nazýva poplatok za požičanie peňazí?", a: ["Úrok", "Kapitál", "Dividenda", "Akcia"], correct: "Úrok", category: "mix", type: "text" },
    { q: "Aký je chemický vzorec vody?", a: ["H2O", "CO2", "NaCl", "CH4"], correct: "H2O", category: "science", type: "text" },
    { q: "Ktorý kanál spája Atlantický a Tichý oceán?", a: ["Panamský", "Suezský", "Korintský", "Kielský"], correct: "Panamský", category: "geography", type: "text" },
    { q: "Ako sa nazýva najmenšia funkčná jednotka obličky?", a: ["Nefrón", "Neurón", "Hepatocyt", "Alveola"], correct: "Nefrón", category: "science", type: "text" },
    { q: "Čo je formálny systém na štúdium správneho usudzovania?", a: ["Logika", "Etika", "Estetika", "Metafyzika"], correct: "Logika", category: "science", type: "text" },
    { q: "Ktorý štát USA má prezývku 'Golden State'?", a: ["Kalifornia", "Texas", "Florida", "New York"], correct: "Kalifornia", category: "geography", type: "text" },
    { q: "Aká je jednotka merania tlaku?", a: ["Pascal", "Joule", "Watt", "Ohm"], correct: "Pascal", category: "science", type: "text" },
    { q: "Ktorý architektonický štýl je charakteristický oblúkmi?", a: ["Románsky", "Gotický", "Barokový", "Moderný"], correct: "Románsky", category: "history", type: "text" },
    { q: "Ako sa volá hlavné mesto Fínska?", a: ["Helsinki", "Turku", "Tampere", "Espoo"], correct: "Helsinki", category: "geography", type: "text" },
    { q: "Ktorý hudobný kľúč sa používa najčastejšie?", a: ["Husľový", "Basový", "Altový", "Tenorový"], correct: "Husľový", category: "mix", type: "text" },
    { q: "Ako sa volá písmo pre nevidiacich?", a: ["Braillovo", "Latinka", "Cyrilika", "Runy"], correct: "Braillovo", category: "mix", type: "text" },
    { q: "V ktorom športe sa používa kimono?", a: ["Judo", "Karate", "Sumo", "Aikido"], correct: "Judo", category: "sport", type: "text" },
    { q: "Čo je najmenšou základnou stavebnou časticou všetkých prvkov?", a: ["Atóm", "Molekula", "Ión", "Elektrón"], correct: "Atóm", category: "science", type: "text" },
    { q: "Ktorý z týchto hudobných žánrov vznikol v USA?", a: ["Jazz", "Reggae", "Flamenco", "Samba"], correct: "Jazz", category: "history", type: "text" },
    { q: "Ktorý plyn sa používa na hasenie požiaru?", a: ["CO2", "O2", "H2", "N2"], correct: "CO2", category: "science", type: "text" },
    { q: "Ktorá planéta má najdlhší deň?", a: ["Venuša", "Urán", "Jupiter", "Neptún"], correct: "Venuša", category: "science", type: "text" },
    { q: "Ako sa volá proces tvorby mlieka u cicavcov?", a: ["Laktácia", "Gestácia", "Ovulácia", "Oxidácia"], correct: "Laktácia", category: "science", type: "text" },
    { q: "Ktorý vitamín je rozpustný v tukoch?", a: ["A", "B", "C", "D"], correct: "A", category: "science", type: "text" },
    { q: "Ktorý orgán sa podieľa na imunitnom systéme?", a: ["Slezina", "Pečeň", "Pankreas", "Žlčník"], correct: "Slezina", category: "science", type: "text" },
    { q: "Ktorý minerál je základom soli?", a: ["Halit", "Sodík", "Draslík", "Vápnik"], correct: "Halit", category: "science", type: "text" },
    { q: "Akú skratku má svetová zdravotnícka organizácia?", a: ["WHO", "UNICEF", "FAO", "IMF"], correct: "WHO", category: "mix", type: "text" },
    { q: "Ktorý politický systém má prezidenta aj parlament?", a: ["Republika", "Monarchia", "Diktatúra", "Autokracia"], correct: "Republika", category: "mix", type: "text" },
    { q: "Ako sa volá najväčší mesiac Saturna?", a: ["Titan", "Ganymed", "Callisto", "Io"], correct: "Titan", category: "science", type: "text" },
    { q: "Čo tvorí najväčší ekosystém na Zemi?", a: ["Oceány", "Pohoria", "Púšte", "Pralesy"], correct: "Oceány", category: "geography", type: "text" },
    { q: "Ako sa nazýva proces, ktorým sa tekutina mení na plyn?", a: ["Odparovanie", "Kondenzácia", "Topenie", "Sublimácia"], correct: "Odparovanie", category: "science", type: "text" },
    { q: "Kto napísal Rómea a Júliu?", a: ["William Shakespeare", "Charles Dickens", "Jane Austen", "Mark Twain"], correct: "William Shakespeare", category: "history", type: "text" },
    { q: "Ktorá rieka je najdlhšia na svete?", a: ["Níl", "Amazonka", "Jang-c’-ťiang", "Mississippi"], correct: "Níl", category: "geography", type: "text" },
    { q: "Koľko hráčov je v hokejovom tíme na ľade?", a: ["6", "5", "7", "11"], correct: "6", category: "sport", type: "text" },
    { q: "Kde sa konali prvé moderné olympijské hry?", a: ["Atény", "Paríž", "Londýn", "Rím"], correct: "Atény", category: "sport", type: "text" },
    { q: "Ktorý z týchto štátov nehraničí so Slovenskom?", a: ["Nemecko", "Poľsko", "Rakúsko", "Maďarsko"], correct: "Nemecko", category: "geography", type: "text" },
    { q: "Ako sa volá najvyšší vrch sveta?", a: ["Mount Everest", "K2", "Kangčendžonga", "Lhoce"], correct: "Mount Everest", category: "geography", type: "text" },
    { q: "Ktorá planéta je najbližšie k Slnku?", a: ["Merkúr", "Venuša", "Mars", "Zem"], correct: "Merkúr", category: "science", type: "text" },
    { q: "Akú chemickú značku má zlato?", a: ["Au", "Ag", "Fe", "Cu"], correct: "Au", category: "science", type: "text" },
    { q: "Ktorý plyn tvorí najväčšiu časť zemskej atmosféry?", a: ["Dusík", "Kyslík", "Argón", "Oxid uhličitý"], correct: "Dusík", category: "science", type: "text" },
    { q: "Koľko kostí má dospelý človek približne?", a: ["206", "180", "256", "312"], correct: "206", category: "science", type: "text" },
    { q: "Ktoré mesto je hlavným mestom Austrálie?", a: ["Canberra", "Sydney", "Melbourne", "Perth"], correct: "Canberra", category: "geography", type: "text" },
    { q: "Na ktorom kontinente sa nachádza púšť Atacama?", a: ["Južná Amerika", "Afrika", "Ázia", "Austrália"], correct: "Južná Amerika", category: "geography", type: "text" },
    { q: "Ktorý oceán je najväčší na Zemi?", a: ["Tichý oceán", "Atlantický oceán", "Indický oceán", "Severný ľadový oceán"], correct: "Tichý oceán", category: "geography", type: "text" },
    { q: "Ktorá krajina má tvar čižmy?", a: ["Taliansko", "Španielsko", "Grécko", "Portugalsko"], correct: "Taliansko", category: "geography", type: "text" },
    { q: "V ktorom roku padol Berlínsky múr?", a: ["1989", "1991", "1985", "1979"], correct: "1989", category: "history", type: "text" },
    { q: "Kto bol prvým prezidentom Československa?", a: ["Tomáš Garrigue Masaryk", "Edvard Beneš", "Milan Rastislav Štefánik", "Gustáv Husák"], correct: "Tomáš Garrigue Masaryk", category: "history", type: "text" },
    { q: "Ktorá staroveká civilizácia postavila Machu Picchu?", a: ["Inkovia", "Mayovia", "Aztékovia", "Egypťania"], correct: "Inkovia", category: "history", type: "text" },
    { q: "V ktorom roku sa začala prvá svetová vojna?", a: ["1914", "1918", "1939", "1912"], correct: "1914", category: "history", type: "text" },
    { q: "Ktorý maliar vytvoril slávnu Monu Lízu?", a: ["Leonardo da Vinci", "Michelangelo", "Pablo Picasso", "Vincent van Gogh"], correct: "Leonardo da Vinci", category: "history", type: "text" },
    { q: "Kto vynašiel kníhtlač v Európe?", a: ["Johannes Gutenberg", "Galileo Galilei", "Isaac Newton", "Thomas Edison"], correct: "Johannes Gutenberg", category: "history", type: "text" },
    { q: "Ktorá staroveká krajina je rodiskom demokracie?", a: ["Grécko", "Rím", "Egypt", "Perzia"], correct: "Grécko", category: "history", type: "text" },
    { q: "Ktorý historický štát viedol Július Cézar?", a: ["Rímska republika", "Byzantská ríša", "Babylon", "Kartágo"], correct: "Rímska republika", category: "history", type: "text" },
    { q: "Koľko minút trvá bežný futbalový zápas?", a: ["90", "80", "100", "60"], correct: "90", category: "sport", type: "text" },
    { q: "Ktorý slovenský hokejista má prezývku 'Big Z'?", a: ["Zdeno Chára", "Marián Hossa", "Peter Bondra", "Miroslav Šatan"], correct: "Zdeno Chára", category: "sport", type: "text" },
    { q: "Koľko kruhov má olympijská vlajka?", a: ["5", "4", "6", "7"], correct: "5", category: "sport", type: "text" },
    { q: "V ktorom športe sa hrá o Wimbledon?", a: ["Tenis", "Golf", "Bedminton", "Kriket"], correct: "Tenis", category: "sport", type: "text" },
    { q: "Koľko hráčov za jeden tím je na ihrisku v basketbale?", a: ["5", "6", "7", "4"], correct: "5", category: "sport", type: "text" },
    { q: "Akú vzdialenosť má klasický maratón (približne)?", a: ["42 km", "21 km", "50 km", "35 km"], correct: "42 km", category: "sport", type: "text" },
    { q: "Ktorá krajina vyhrala majstrovstvá sveta vo futbale najviac krát?", a: ["Brazília", "Nemecko", "Taliansko", "Argentína"], correct: "Brazília", category: "sport", type: "text" },
    { q: "Ktorá slovenská lyžiarka získala veľký krištáľový glóbus?", a: ["Petra Vlhová", "Veronika Velez-Zuzulová", "Henrieta Farkašová", "Anastasia Kuzminová"], correct: "Petra Vlhová", category: "sport", type: "text" },
    { q: "Koľko strún má štandardná gitara?", a: ["6", "4", "8", "12"], correct: "6", category: "mix", type: "text" },
    { q: "Ktorá mena sa používa vo Švajčiarsku?", a: ["Švajčiarsky frank", "Euro", "Švajčiarska koruna", "Libra"], correct: "Švajčiarsky frank", category: "mix", type: "text" },
    { q: "Koľko farieb má štandardná Rubikova kocka?", a: ["6", "4", "8", "9"], correct: "6", category: "mix", type: "text" },
    { q: "Ako sa volá hlavný hrdina filmu Piráti z Karibiku?", a: ["Jack Sparrow", "Will Turner", "Hector Barbossa", "Davy Jones"], correct: "Jack Sparrow", category: "mix", type: "text" },
    { q: "Koľko dní má prestupný rok?", a: ["366", "365", "364", "360"], correct: "366", category: "mix", type: "text" },
    
    // Obrazkove otazky
    { q: "Aké mesto je na obrázku?", img: "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=400&q=80", a: ["Paríž", "Rím", "Londýn", "New York"], correct: "Paríž", category: "geography", type: "image" },
    { q: "Aký šport je na obrázku?", img: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=400&q=80", a: ["Futbal", "Basketbal", "Tenis", "Hokej"], correct: "Futbal", category: "sport", type: "image" },
    { q: "Aké zviera je na obrázku?", img: "https://images.unsplash.com/photo-1546182990-dffeafbe841d?auto=format&fit=crop&w=400&q=80", a: ["Lev", "Tiger", "Slon", "Gepard"], correct: "Lev", category: "science", type: "image" },
    { q: "Aká pamiatka je na obrázku?", img: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=400&q=80", a: ["Koloseum", "Eiffelova veža", "Socha slobody", "Taj Mahal"], correct: "Koloseum", category: "history", type: "image" },
    { q: "Aké auto je na obrázku?", img: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=400&q=80", a: ["Športové", "Rodinné", "Kamión", "Traktor"], correct: "Športové", category: "mix", type: "image" },
    { q: "Aká tekutina je v pohári?", img: "https://images.unsplash.com/photo-1556881286-fc6915169721?auto=format&fit=crop&w=400&q=80", a: ["Káva", "Čaj", "Voda", "Džús"], correct: "Káva", category: "mix", type: "image" }
];


const BATTLE_QUESTION_COUNT = 10;
const QUESTION_DURATION_MS = 10000; // 10 sekúnd
const INTRO_ANIMATION_DELAY = 8500; // Čas na animáciu (musí sedieť s klientom VS_ANIMATION_DURATION_MS)

const matchmakingQueue = [];
const activeMatches = new Map();
const activeParties = new Map(); 
const onlineUsers = new Map(); // lowerUsername -> { username, avatar, sockets: Set<WebSocket> }
const pendingInvites = new Map(); // inviteId -> { id, mode, from, fromAvatar, to, toAvatar, timer, createdAt }

function shuffleArray(array) {
    const shuffled = array.map(v => ({ v, sort: Math.random() }))
        .sort((a, b) => a.sort - b.sort)
        .map(o => o.v);
    return shuffled;
}

class Player {
    constructor(ws, username, avatar, extras = {}) {
        this.ws = ws;
        this.username = username;
        this.avatar = avatar;
        this.extras = extras;
        this.score = 0;
        this.answered = false;
        this.time = Infinity;
        this.matchId = null;
        this.lastAnswer = null;
        this.status = '?'; 
    }
}

class Match {
    constructor(player1, player2, options = {}) {
        this.id = Math.random().toString(36).substring(2, 9);
        this.player1 = player1;
        this.player2 = player2;
        this.players = [player1, player2];
        this.mode = 'duel';
        this.friendly = Boolean(options.friendly);
        this.ended = false;
        this.introTimer = null;
        this.questionTimer = null;
        this.nextTimer = null;
        this.currentQuestionStartTime = 0;
        this.currentQuestionIndex = 0;

        this.questions = this.selectQuestions(QUESTIONS_DB, BATTLE_QUESTION_COUNT, "mix", "text");

        this.players.forEach(p => {
            p.score = 0;
            p.answered = false;
            p.time = Infinity;
            p.lastAnswer = null;
            p.status = '?';
            p.matchId = this.id;
        });
    }

    selectQuestions(source, count, category = 'mix', type = 'text') {
        let filtered = source;
        if (category && category !== 'mix') {
            filtered = filtered.filter(q => q.category === category);
        }
        if (type === 'classic') type = 'text';
        if (type) {
            filtered = filtered.filter(q => q.type === type);
        }
        
        if (filtered.length === 0) {
            filtered = source.filter(q => q.type === type);
            if (filtered.length === 0) {
                filtered = source;
            }
        }
        
        const shuffledQuestions = shuffleArray(filtered).slice(0, count); 
        return shuffledQuestions.map(q => {
            const answers = [...q.a];
            const randomizedAnswers = shuffleArray(answers);
            return {
                q: q.q,
                img: q.img,
                a: randomizedAnswers, 
                correct: q.correct 
            };
        });
    }

    start() {
        activeMatches.set(this.id, this);
        this.sendToAll({
            type: 'match.found',
            payload: this.getMatchData()
        });

        this.introTimer = setTimeout(() => {
            if (!this.ended) {
                this.sendNextQuestion();
            }
        }, INTRO_ANIMATION_DELAY);
    }

    getMatchData() {
        const safeIdx = Math.min(this.currentQuestionIndex, Math.max(0, this.questions.length - 1));
        const currentQ = this.questions[safeIdx] || { q: '', a: [] };
        const questionData = {
            q: currentQ.q,
            a: currentQ.a, 
            startTime: Date.now() 
        };

        return {
            matchId: this.id,
            mode: this.mode,
            friendly: this.friendly,
            player1: { username: this.player1.username, avatar: this.player1.avatar },
            player2: { username: this.player2.username, avatar: this.player2.avatar },
            player1Score: this.player1.score,
            player2Score: this.player2.score,
            questionsCount: this.questions.length,
            currentQuestionIndex: this.currentQuestionIndex + 1,
            currentQuestion: questionData,
            player1Status: this.player1.status, 
            player2Status: this.player2.status 
        };
    }

    sendToAll(message) {
        const json = JSON.stringify(message);
        this.players.forEach(p => {
            if (p.ws && p.ws.readyState === WebSocket.OPEN) {
                p.ws.send(json);
            }
        });
    }

    sendNextQuestion() {
        if (this.ended) return;

        if (this.currentQuestionIndex >= this.questions.length) {
            this.end();
            return;
        }
        
        this.currentQuestionStartTime = Date.now(); 

        this.players.forEach(p => {
            p.answered = false;
            p.time = Infinity;
            p.lastAnswer = null;
            p.status = '?'; 
        });

        this.sendToAll({
            type: 'match.next_question',
            payload: this.getMatchData()
        });

        clearTimeout(this.questionTimer);
        this.questionTimer = setTimeout(() => {
            this.evaluateQuestion();
        }, QUESTION_DURATION_MS);
    }

    handleAnswer(player, answer, time) {
        if (this.ended || player.answered) return;

        player.answered = true;
        player.time = time;
        player.lastAnswer = answer;
        player.status = 'Odpovedané'; 
        
        this.sendAnswerStatusUpdate(); 

        const opponent = player === this.player1 ? this.player2 : this.player1;
        if (opponent.answered) {
            clearTimeout(this.questionTimer);
            this.evaluateQuestion();
        }
    }
    
    sendAnswerStatusUpdate() {
        this.sendToAll({
            type: 'match.status_update',
            payload: {
                matchId: this.id,
                mode: this.mode,
                friendly: this.friendly,
                player1Status: this.player1.status, 
                player2Status: this.player2.status  
            }
        });
    }

    evaluateQuestion() {
        if (this.ended) return;
        clearTimeout(this.questionTimer);

        const currentQ = this.questions[this.currentQuestionIndex];
        let correctP1 = false;
        let correctP2 = false;
        
        this.players.forEach(p => {
            if (p.status === '?') {
                p.status = '?'; 
            } else if (p.status === 'Odpovedané') {
                if (p.lastAnswer === currentQ.correct) {
                    p.status = 'Správne';
                    if (p === this.player1) correctP1 = true;
                    else correctP2 = true;
                } else {
                    p.status = 'Nesprávne';
                }
            }
        });

        if (correctP1) this.player1.score += 1;
        if (correctP2) this.player2.score += 1;

        this.sendToAll({
            type: 'match.update',
            payload: {
                ...this.getMatchData(), 
                correctAnswer: currentQ.correct, 
                player1Status: this.player1.status,
                player2Status: this.player2.status
            }
        });
        
        this.currentQuestionIndex++;

        clearTimeout(this.nextTimer);
        this.nextTimer = setTimeout(() => {
            if (!this.ended) {
                this.sendNextQuestion();
            }
        }, 1500); 
    }

    end() {
        if (this.ended) return;
        this.ended = true;
        clearTimeout(this.introTimer);
        clearTimeout(this.questionTimer);
        clearTimeout(this.nextTimer);
        this.sendToAll({
            type: 'match.end',
            payload: {
                mode: this.mode,
                friendly: this.friendly,
                player1: { username: this.player1.username },
                player2: { username: this.player2.username },
                finalScores: {
                    player1Score: this.player1.score,
                    player2Score: this.player2.score
                }
            }
        });
        this.cleanup();
    }

    cleanup() {
        this.ended = true;
        clearTimeout(this.introTimer);
        clearTimeout(this.questionTimer);
        clearTimeout(this.nextTimer);
        activeMatches.delete(this.id);
        this.players.forEach(p => {
            if (p.matchId === this.id) {
                p.matchId = null;
            }
        });
    }
}

// =======================================================

function tryMatchmaking(player) {
    if (matchmakingQueue.includes(player)) return;
    if (matchmakingQueue.length > 0) {
        const opponent = matchmakingQueue.shift(); 
        
        if (!opponent || !opponent.ws || opponent.ws.readyState !== WebSocket.OPEN || opponent.username === player.username) {
            tryMatchmaking(player);
            return;
        }

        const match = new Match(player, opponent, { mode: 'duel', friendly: false });
        match.start();

    } else {
        matchmakingQueue.push(player);
        player.ws.send(JSON.stringify({
            type: 'matchmaking.waiting',
            message: 'Hľadá sa protihráč...'
        }));
    }
}


const DEFAULT_PARTY_SETTINGS = {
    category: 'mix',
    timePerQuestion: 10,
    targetScore: 100,
    speedBonus: false
};

const VALID_PARTY_CATEGORIES = ['mix', 'science', 'geography', 'history', 'sport'];

function sanitizePartySettings(raw = {}, prev = DEFAULT_PARTY_SETTINGS) {
    const category = VALID_PARTY_CATEGORIES.includes(raw.category) ? raw.category : prev.category;
    let timeSec = Number(raw.timePerQuestion);
    if (!Number.isFinite(timeSec)) timeSec = prev.timePerQuestion;
    timeSec = Math.round(timeSec / 5) * 5;
    timeSec = Math.max(10, Math.min(30, timeSec));

    let targetScore = Number(raw.targetScore);
    if (!Number.isFinite(targetScore)) targetScore = prev.targetScore;
    targetScore = Math.round(targetScore / 10) * 10;
    targetScore = Math.max(50, Math.min(200, targetScore));

    const speedBonus = typeof raw.speedBonus === 'boolean' ? raw.speedBonus : prev.speedBonus;
    return { category, timePerQuestion: timeSec, targetScore, speedBonus };
}

class PartyGame {
    constructor(party) {
        this.party = party;
        this.settings = { ...party.settings };
        this.durationMs = this.settings.timePerQuestion * 1000;
        this.questionPool = [];
        this.questionIndex = 0;
        this.questionTimer = null;
        this.nextTimer = null;
        this.currentQuestion = null;
        this.currentQuestionStartTime = 0;
        this.roundLocked = false;
        this.ended = false;
        this.playerStates = new Map();

        party.players.forEach(p => {
            this.playerStates.set(p.username, {
                username: p.username,
                avatar: p.avatar,
                isHost: p.username === party.host,
                score: 0,
                totalCorrectTimeMs: 0,
                answered: false,
                answer: null,
                answerElapsedMs: Infinity,
                status: '?',
                delta: 0
            });
        });

        this.refillQuestions();
    }

    refillQuestions() {
        let filtered = QUESTIONS_DB.filter(q => q.type === 'text');
        if (this.settings.category && this.settings.category !== 'mix') {
            const byCat = filtered.filter(q => q.category === this.settings.category);
            if (byCat.length > 0) filtered = byCat;
        }
        const batch = shuffleArray(filtered).map(q => ({
            q: q.q,
            a: shuffleArray([...q.a]),
            correct: q.correct
        }));
        this.questionPool.push(...batch);
    }

    broadcast(message) {
        const json = JSON.stringify(message);
        this.party.players.forEach(p => {
            if (p.ws.readyState === WebSocket.OPEN) {
                p.ws.send(json);
            }
        });
    }

    getOrderedPlayers() {
        return Array.from(this.playerStates.values())
            .filter(st => this.party.players.some(p => p.username === st.username))
            .map(st => ({
                username: st.username,
                avatar: st.avatar,
                isHost: st.username === this.party.host,
                score: st.score,
                status: st.status,
                delta: st.delta,
                totalCorrectTimeMs: st.totalCorrectTimeMs
            }))
            .sort((a, b) => {
                if (b.score !== a.score) return b.score - a.score;
                return a.totalCorrectTimeMs - b.totalCorrectTimeMs;
            });
    }

    start() {
        this.broadcast({
            type: 'party.game_start',
            payload: {
                roomName: this.party.name,
                settings: this.settings,
                players: this.getOrderedPlayers()
            }
        });

        this.nextTimer = setTimeout(() => {
            this.sendNextQuestion();
        }, 3200);
    }

    sendNextQuestion() {
        if (this.ended || !activeParties.has(this.party.code)) return;

        if (this.questionIndex >= this.questionPool.length) {
            this.refillQuestions();
        }

        this.currentQuestion = this.questionPool[this.questionIndex];
        this.questionIndex += 1;
        this.roundLocked = false;
        this.currentQuestionStartTime = Date.now();

        this.playerStates.forEach(st => {
            st.answered = false;
            st.answer = null;
            st.answerElapsedMs = Infinity;
            st.status = '?';
            st.delta = 0;
        });

        this.broadcast({
            type: 'party.next_question',
            payload: {
                questionNumber: this.questionIndex,
                durationMs: this.durationMs,
                targetScore: this.settings.targetScore,
                speedBonus: this.settings.speedBonus,
                question: {
                    q: this.currentQuestion.q,
                    a: this.currentQuestion.a
                },
                players: this.getOrderedPlayers()
            }
        });

        clearTimeout(this.questionTimer);
        this.questionTimer = setTimeout(() => {
            this.evaluateQuestion();
        }, this.durationMs);
    }

    handleAnswer(username, answer) {
        if (this.ended || this.roundLocked) return;
        const st = this.playerStates.get(username);
        if (!st || st.answered) return;

        const elapsed = Math.max(0, Date.now() - this.currentQuestionStartTime);
        if (elapsed > this.durationMs + 500) return;

        st.answered = true;
        st.answer = answer;
        st.answerElapsedMs = Math.min(elapsed, this.durationMs);
        st.status = 'Odpovedané';

        this.broadcast({
            type: 'party.player_status',
            payload: {
                username: st.username,
                status: 'Odpovedané',
                players: this.getOrderedPlayers()
            }
        });

        const allActiveAnswered = this.party.players.every(p => {
            const pState = this.playerStates.get(p.username);
            return pState && pState.answered;
        });

        if (allActiveAnswered) {
            clearTimeout(this.questionTimer);
            this.evaluateQuestion();
        }
    }

    evaluateQuestion() {
        if (this.ended || this.roundLocked) return;
        this.roundLocked = true;
        clearTimeout(this.questionTimer);

        const correctAnswer = this.currentQuestion ? this.currentQuestion.correct : null;

        this.party.players.forEach(p => {
            const st = this.playerStates.get(p.username);
            if (!st) return;

            if (!st.answered) {
                st.status = 'Čas vypršal';
                st.delta = 0;
            } else if (st.answer === correctAnswer) {
                st.status = 'Správne';
                let pts = 10;
                if (this.settings.speedBonus) {
                    const remaining = Math.max(0, this.durationMs - st.answerElapsedMs);
                    const ratio = remaining / this.durationMs;
                    pts = Math.max(1, Math.min(10, Math.round(ratio * 10)));
                }
                st.delta = pts;
                st.score += pts;
                st.totalCorrectTimeMs += st.answerElapsedMs;
            } else {
                st.status = 'Nesprávne';
                st.delta = 0;
            }
        });

        const ordered = this.getOrderedPlayers();
        const reachedTarget = ordered.filter(p => p.score >= this.settings.targetScore);
        const hasWinner = reachedTarget.length > 0;

        this.broadcast({
            type: 'party.question_result',
            payload: {
                correctAnswer,
                players: ordered,
                hasWinner
            }
        });

        if (hasWinner) {
            this.nextTimer = setTimeout(() => {
                this.end(ordered[0]);
            }, 2200);
        } else {
            this.nextTimer = setTimeout(() => {
                this.sendNextQuestion();
            }, 2200);
        }
    }

    handlePlayerDisconnect(username) {
        this.playerStates.delete(username);
        if (this.ended) return;

        if (this.party.players.length < 3) {
            this.cleanup();
            this.party.state = 'lobby';
            this.party.game = null;
            this.broadcast({
                type: 'party.returned_lobby',
                message: 'Hra bola ukončená, v miestnosti ostali menej ako 3 hráči.',
                payload: {
                    players: this.party.players.map(p => ({ username: p.username, avatar: p.avatar, isHost: p.username === this.party.host })),
                    settings: this.party.settings
                }
            });
            return;
        }

        const allRemainingAnswered = this.party.players.every(p => {
            const st = this.playerStates.get(p.username);
            return st && st.answered;
        });
        if (!this.roundLocked && allRemainingAnswered) {
            clearTimeout(this.questionTimer);
            this.evaluateQuestion();
        }
    }

    end(winner) {
        if (this.ended) return;
        this.ended = true;
        this.cleanup();
        this.party.state = 'finished';

        const rankings = this.getOrderedPlayers();
        this.broadcast({
            type: 'party.game_end',
            payload: {
                winner: winner || rankings[0] || null,
                rankings,
                settings: this.settings
            }
        });
    }

    cleanup() {
        this.ended = true;
        clearTimeout(this.questionTimer);
        clearTimeout(this.nextTimer);
    }
}

function getPublicPartiesList() {
    const rooms = [];
    for (const pty of activeParties.values()) {
        if (pty.visibility === 'public' && pty.state === 'lobby' && pty.players.length > 0) {
            rooms.push({
                code: pty.code,
                name: pty.name,
                host: pty.host,
                playerCount: pty.players.length,
                maxPlayers: 10,
                category: pty.settings?.category || 'mix',
                timePerQuestion: pty.settings?.timePerQuestion || 10,
                targetScore: pty.settings?.targetScore || 100,
                speedBonus: Boolean(pty.settings?.speedBonus)
            });
        }
    }
    return rooms;
}

function broadcastPublicParties() {
    const payload = JSON.stringify({
        type: 'party.public_list',
        payload: { rooms: getPublicPartiesList() }
    });
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(payload);
        }
    });
}

function leaveParty(ws, player) {
    let shouldBroadcastPublic = false;
    if (player && player.partyCode) {
        const pCode = player.partyCode;
        const pty = activeParties.get(pCode);
        if (pty) {
            if (pty.visibility === 'public') {
                shouldBroadcastPublic = true;
            }
            if (pty.host === player.username) {
                // Host left, destroy the room and clean up any running game
                if (pty.game) {
                    pty.game.cleanup();
                    pty.game = null;
                }
                pty.players.forEach(p => {
                    if (p.ws !== ws && p.ws.readyState === 1 /* WebSocket.OPEN */) {
                        p.ws.send(JSON.stringify({ 
                            type: 'party.closed', 
                            message: 'Hostiteľ sa odpojil a miestnosť bola zrušená.' 
                        }));
                    }
                });
                activeParties.delete(pCode);
            } else {
                // Regular player left
                pty.players = pty.players.filter(p => p.ws !== ws);
                if (pty.players.length === 0) {
                    if (pty.game) {
                        pty.game.cleanup();
                        pty.game = null;
                    }
                    activeParties.delete(pCode);
                } else {
                    pty.players.forEach(p => {
                        if (p.ws.readyState === 1 /* WebSocket.OPEN */) {
                            p.ws.send(JSON.stringify({ 
                                type: 'party.update', 
                                payload: { players: pty.players.map(pl => ({ username: pl.username, avatar: pl.avatar, isHost: pl.username === pty.host })) } 
                            }));
                        }
                    });
                    if (pty.game) {
                        pty.game.handlePlayerDisconnect(player.username);
                    }
                }
            }
        }
        player.partyCode = null;
    }
    if (shouldBroadcastPublic) {
        broadcastPublicParties();
    }
}

function getOnlineList() {
    return Array.from(onlineUsers.values()).map(u => ({
        username: u.username,
        avatar: u.avatar
    }));
}

function broadcastPresence() {
    const payload = JSON.stringify({
        type: 'presence.list',
        payload: { online: getOnlineList() }
    });
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(payload);
        }
    });
}

function sendToUser(username, messageObj) {
    const key = String(username || '').trim().toLowerCase();
    const entry = onlineUsers.get(key);
    if (!entry) return false;
    const json = JSON.stringify(messageObj);
    let sent = false;
    entry.sockets.forEach(sock => {
        if (sock.readyState === WebSocket.OPEN) {
            sock.send(json);
            sent = true;
        }
    });
    return sent;
}

function isUserBusy(username) {
    const lower = String(username || '').trim().toLowerCase();
    if (!lower) return false;
    for (const match of activeMatches.values()) {
        if (match.player1.username.toLowerCase() === lower || match.player2.username.toLowerCase() === lower) {
            return true;
        }
    }
    if (matchmakingQueue.some(p => p.username && p.username.toLowerCase() === lower)) {
        return true;
    }
    for (const pty of activeParties.values()) {
        if (pty.players.some(p => p.username && p.username.toLowerCase() === lower)) {
            return true;
        }
    }
    return false;
}

function clearInvitesInvolving(username, reasonForTarget = 'invite.declined') {
    const lower = String(username || '').trim().toLowerCase();
    if (!lower) return;
    for (const [inviteId, inv] of pendingInvites.entries()) {
        if (inv.from.toLowerCase() === lower) {
            clearTimeout(inv.timer);
            pendingInvites.delete(inviteId);
            sendToUser(inv.to, {
                type: 'invite.cancelled',
                payload: { inviteId, by: inv.from, mode: inv.mode }
            });
        } else if (inv.to.toLowerCase() === lower) {
            clearTimeout(inv.timer);
            pendingInvites.delete(inviteId);
            sendToUser(inv.from, {
                type: reasonForTarget,
                payload: { inviteId, by: inv.to, mode: inv.mode }
            });
        }
    }
}

function registerPresence(ws, rawUsername, rawAvatar) {
    const cleanUsername = String(rawUsername || '').trim().slice(0, 50);
    if (!cleanUsername) return false;
    const cleanAvatar = (typeof rawAvatar === 'string' && rawAvatar.trim()) ? rawAvatar.trim().slice(0, 300) : 'icons/user_dm.png';
    const newKey = cleanUsername.toLowerCase();

    if (ws._username && ws._username.toLowerCase() !== newKey) {
        unregisterPresence(ws, false);
    }

    let entry = onlineUsers.get(newKey);
    let changed = false;
    if (!entry) {
        entry = { username: cleanUsername, avatar: cleanAvatar, sockets: new Set() };
        onlineUsers.set(newKey, entry);
        changed = true;
    } else if (entry.avatar !== cleanAvatar) {
        entry.avatar = cleanAvatar;
        changed = true;
    }

    entry.sockets.add(ws);
    ws._username = cleanUsername;
    ws._avatar = cleanAvatar;

    if (ws._player) {
        ws._player.username = cleanUsername;
        ws._player.avatar = cleanAvatar;
        ws._player.ws = ws;
    } else {
        ws._player = new Player(ws, cleanUsername, cleanAvatar, {});
    }

    if (changed) {
        broadcastPresence();
    }
    return true;
}

function unregisterPresence(ws, shouldBroadcast = true) {
    if (!ws._username) return;
    const key = ws._username.toLowerCase();
    const entry = onlineUsers.get(key);
    if (entry) {
        entry.sockets.delete(ws);
        if (entry.sockets.size === 0) {
            onlineUsers.delete(key);
            clearInvitesInvolving(ws._username, 'invite.declined');
            if (shouldBroadcast) broadcastPresence();
        }
    }
    ws._username = null;
}

wss.on('connection', (ws) => {
    console.log('NEW WS CONNECTION');
    let player = null;
    ws.isAlive = true;

    ws.on('pong', () => {
        ws.isAlive = true;
    });

    ws.on('message', (message) => {
        let data;
        try {
            data = JSON.parse(message.toString());
        } catch (err) {
            return;
        }
        if (!data || typeof data.type !== 'string') return;

        switch (data.type) {
            case 'presence.register':
                if (registerPresence(ws, data.username, data.avatar)) {
                    player = ws._player;
                    if (ws.readyState === WebSocket.OPEN) {
                        ws.send(JSON.stringify({
                            type: 'presence.list',
                            payload: { online: getOnlineList() }
                        }));
                    }
                }
                break;

            case 'presence.query':
                if (ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({
                        type: 'presence.list',
                        payload: { online: getOnlineList() }
                    }));
                }
                break;

            case 'invite.send': {
                if (data.username) {
                    registerPresence(ws, data.username, data.avatar);
                    player = ws._player;
                }
                const senderName = ws._username;
                const senderAvatar = ws._avatar || 'icons/user_dm.png';
                const targetRaw = String(data.target || '').trim().slice(0, 50);
                const mode = 'duel';

                if (!senderName || !targetRaw) {
                    ws.send(JSON.stringify({ type: 'invite.error', scope: 'outgoing', message: 'Neplatný cieľ pozvánky.' }));
                    return;
                }
                if (senderName.toLowerCase() === targetRaw.toLowerCase()) {
                    ws.send(JSON.stringify({ type: 'invite.error', scope: 'outgoing', message: 'Nemôžete pozvať sám seba.' }));
                    return;
                }
                if (isUserBusy(senderName)) {
                    ws.send(JSON.stringify({ type: 'invite.error', scope: 'outgoing', message: 'Momentálne ste v inej hre.' }));
                    return;
                }

                const targetEntry = onlineUsers.get(targetRaw.toLowerCase());
                if (!targetEntry || targetEntry.sockets.size === 0) {
                    ws.send(JSON.stringify({ type: 'invite.error', scope: 'outgoing', message: `Používateľ ${targetRaw} nie je momentálne online.` }));
                    return;
                }
                if (isUserBusy(targetEntry.username)) {
                    ws.send(JSON.stringify({ type: 'invite.error', scope: 'outgoing', message: `Používateľ ${targetEntry.username} práve hrá inú hru.` }));
                    return;
                }

                for (const existing of pendingInvites.values()) {
                    if (existing.from.toLowerCase() === senderName.toLowerCase()) {
                        ws.send(JSON.stringify({ type: 'invite.error', scope: 'outgoing', message: 'Už máte odoslanú aktívnu pozvánku.' }));
                        return;
                    }
                    if (existing.from.toLowerCase() === targetEntry.username.toLowerCase() && existing.to.toLowerCase() === senderName.toLowerCase()) {
                        ws.send(JSON.stringify({
                            type: 'invite.error',
                            scope: 'outgoing',
                            code: 'mutual_invite_exists',
                            message: `Používateľ ${existing.from} vám už poslal pozvánku.`
                        }));
                        ws.send(JSON.stringify({
                            type: 'invite.incoming',
                            payload: {
                                inviteId: existing.id,
                                mode: existing.mode,
                                from: existing.from,
                                fromAvatar: existing.fromAvatar
                            }
                        }));
                        return;
                    }
                }

                const inviteId = Math.random().toString(36).substring(2, 10);
                const timer = setTimeout(() => {
                    const inv = pendingInvites.get(inviteId);
                    if (!inv) return;
                    pendingInvites.delete(inviteId);
                    sendToUser(inv.from, {
                        type: 'invite.expired',
                        payload: { inviteId, to: inv.to, mode: inv.mode }
                    });
                    sendToUser(inv.to, {
                        type: 'invite.expired',
                        payload: { inviteId, from: inv.from, mode: inv.mode }
                    });
                }, 30000);

                const inviteObj = {
                    id: inviteId,
                    mode,
                    from: senderName,
                    fromAvatar: senderAvatar,
                    to: targetEntry.username,
                    toAvatar: targetEntry.avatar,
                    timer,
                    createdAt: Date.now()
                };
                pendingInvites.set(inviteId, inviteObj);

                ws.send(JSON.stringify({
                    type: 'invite.sent',
                    payload: {
                        inviteId,
                        mode,
                        to: targetEntry.username,
                        toAvatar: targetEntry.avatar
                    }
                }));

                sendToUser(targetEntry.username, {
                    type: 'invite.incoming',
                    payload: {
                        inviteId,
                        mode,
                        from: senderName,
                        fromAvatar: senderAvatar
                    }
                });
                break;
            }

            case 'invite.accept': {
                if (data.username) {
                    registerPresence(ws, data.username, data.avatar);
                    player = ws._player;
                }
                const inviteId = String(data.inviteId || '').trim();
                const inv = pendingInvites.get(inviteId);
                if (!inv) {
                    ws.send(JSON.stringify({ type: 'invite.error', scope: 'incoming', message: 'Pozvánka už vypršala alebo bola zrušená.' }));
                    return;
                }
                if (!ws._username || ws._username.toLowerCase() !== inv.to.toLowerCase()) {
                    ws.send(JSON.stringify({ type: 'invite.error', scope: 'incoming', message: 'Táto pozvánka nepatrí vášmu účtu.' }));
                    return;
                }

                clearTimeout(inv.timer);
                pendingInvites.delete(inviteId);

                if (isUserBusy(inv.to)) {
                    ws.send(JSON.stringify({ type: 'invite.error', scope: 'incoming', message: 'Momentálne ste v inej hre.' }));
                    sendToUser(inv.from, { type: 'invite.error', scope: 'outgoing', message: `Používateľ ${inv.to} je momentálne v inej hre.` });
                    return;
                }

                const fromEntry = onlineUsers.get(inv.from.toLowerCase());
                const fromWs = fromEntry ? Array.from(fromEntry.sockets).find(s => s.readyState === WebSocket.OPEN) : null;
                if (!fromWs || isUserBusy(inv.from)) {
                    ws.send(JSON.stringify({ type: 'invite.error', scope: 'incoming', message: `Používateľ ${inv.from} už nie je dostupný.` }));
                    return;
                }

                // Clear any other pending invites involving these two players before starting
                clearInvitesInvolving(inv.from, 'invite.declined');
                clearInvitesInvolving(inv.to, 'invite.declined');

                const p1 = fromWs._player || new Player(fromWs, inv.from, inv.fromAvatar, {});
                p1.ws = fromWs;
                p1.username = inv.from;
                p1.avatar = fromEntry.avatar || inv.fromAvatar;

                const p2 = player || ws._player || new Player(ws, inv.to, inv.toAvatar, {});
                p2.ws = ws;
                p2.username = inv.to;
                p2.avatar = ws._avatar || inv.toAvatar;

                fromWs._player = p1;
                ws._player = p2;
                player = p2;

                const match = new Match(p1, p2, { mode: inv.mode, friendly: true });
                match.start();
                break;
            }

            case 'invite.decline': {
                const inviteId = String(data.inviteId || '').trim();
                const inv = pendingInvites.get(inviteId);
                if (!inv) return;
                if (!ws._username || ws._username.toLowerCase() !== inv.to.toLowerCase()) return;
                clearTimeout(inv.timer);
                pendingInvites.delete(inviteId);
                sendToUser(inv.from, {
                    type: 'invite.declined',
                    payload: { inviteId, by: inv.to, mode: inv.mode }
                });
                break;
            }

            case 'invite.cancel': {
                const inviteId = String(data.inviteId || '').trim();
                const inv = pendingInvites.get(inviteId);
                if (!inv) return;
                if (!ws._username || ws._username.toLowerCase() !== inv.from.toLowerCase()) return;
                clearTimeout(inv.timer);
                pendingInvites.delete(inviteId);
                sendToUser(inv.to, {
                    type: 'invite.cancelled',
                    payload: { inviteId, by: inv.from, mode: inv.mode }
                });
                break;
            }

            case 'party.list_public': {
                if (ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({
                        type: 'party.public_list',
                        payload: { rooms: getPublicPartiesList() }
                    }));
                }
                break;
            }

            case 'party.create': {
                if (data.username) {
                    registerPresence(ws, data.username, data.avatar);
                    player = ws._player;
                }
                leaveParty(ws, player);
                const roomCode = Math.random().toString(36).substring(2, 7).toUpperCase();
                const roomName = String(data.roomName || 'Párty').trim().slice(0, 24) || 'Párty';
                const visibility = data.visibility === 'public' ? 'public' : 'private';
                const pUsername = (player && player.username) || data.username;
                const pAvatar = (player && player.avatar) || data.avatar;
                const newParty = {
                    code: roomCode,
                    name: roomName,
                    visibility,
                    host: pUsername,
                    players: [{ ws, username: pUsername, avatar: pAvatar }],
                    settings: { ...DEFAULT_PARTY_SETTINGS },
                    state: 'lobby',
                    game: null
                };
                activeParties.set(roomCode, newParty);
                if (!player) {
                    player = new Player(ws, pUsername, pAvatar, {});
                    ws._player = player;
                }
                player.partyCode = roomCode;
                ws.send(JSON.stringify({
                    type: 'party.joined',
                    payload: {
                        code: roomCode,
                        name: roomName,
                        visibility,
                        isHost: true,
                        settings: newParty.settings,
                        players: newParty.players.map(p => ({ username: p.username, avatar: p.avatar, isHost: p.username === newParty.host }))
                    }
                }));
                if (visibility === 'public') {
                    broadcastPublicParties();
                }
                break;
            }

            case 'party.join': {
                if (data.username) {
                    registerPresence(ws, data.username, data.avatar);
                    player = ws._player;
                }
                leaveParty(ws, player);
                const codeToJoin = (data.code || '').toUpperCase();
                const partyToJoin = activeParties.get(codeToJoin);
                if (partyToJoin) {
                    if (partyToJoin.players.length >= 10) {
                        ws.send(JSON.stringify({ type: 'party.error', message: 'Miestnosť je plná.' }));
                        return;
                    }
                    if (partyToJoin.state !== 'lobby') {
                        ws.send(JSON.stringify({ type: 'party.error', message: 'Hra už prebieha.' }));
                        return;
                    }
                    const pUsername = (player && player.username) || data.username;
                    const pAvatar = (player && player.avatar) || data.avatar;
                    if (!player) {
                        player = new Player(ws, pUsername, pAvatar, {});
                        ws._player = player;
                    }
                    player.partyCode = codeToJoin;
                    partyToJoin.players.push({ ws, username: pUsername, avatar: pAvatar });
                    ws.send(JSON.stringify({
                        type: 'party.joined',
                        payload: {
                            code: codeToJoin,
                            name: partyToJoin.name,
                            visibility: partyToJoin.visibility || 'private',
                            isHost: false,
                            settings: partyToJoin.settings,
                            players: partyToJoin.players.map(p => ({ username: p.username, avatar: p.avatar, isHost: p.username === partyToJoin.host }))
                        }
                    }));
                    
                    partyToJoin.players.forEach(p => {
                        if (p.ws.readyState === WebSocket.OPEN && p.ws !== ws) {
                            p.ws.send(JSON.stringify({
                                type: 'party.update',
                                payload: { players: partyToJoin.players.map(pl => ({ username: pl.username, avatar: pl.avatar, isHost: pl.username === partyToJoin.host })) }
                            }));
                        }
                    });
                    if (partyToJoin.visibility === 'public') {
                        broadcastPublicParties();
                    }
                } else {
                    ws.send(JSON.stringify({ type: 'party.error', message: 'Miestnosť sa nenašla.' }));
                }
                break;
            }

            case 'party.leave':
                leaveParty(ws, player);
                break;

            case 'party.update_settings':
                if (player && player.partyCode) {
                    const pty = activeParties.get(player.partyCode);
                    if (pty && pty.host === player.username && pty.state === 'lobby') {
                        pty.settings = sanitizePartySettings(data.settings || {}, pty.settings);
                        pty.players.forEach(p => {
                            if (p.ws.readyState === WebSocket.OPEN) {
                                p.ws.send(JSON.stringify({
                                    type: 'party.settings_updated',
                                    payload: { settings: pty.settings }
                                }));
                            }
                        });
                        if (pty.visibility === 'public') {
                            broadcastPublicParties();
                        }
                    }
                }
                break;

            case 'client.ping':
                if (ws.readyState === WebSocket.OPEN) {
                    ws.isAlive = true;
                    ws.send(JSON.stringify({ type: 'server.pong' }));
                }
                break;

            case 'party.start':
                if (player && player.partyCode) {
                    const pCode = player.partyCode;
                    const pty = activeParties.get(pCode);
                    if (pty && pty.host === player.username) {
                        const prevLen = pty.players.length;
                        pty.players = pty.players.filter(p => p.ws && p.ws.readyState === WebSocket.OPEN);
                        if (pty.players.length !== prevLen) {
                            pty.players.forEach(p => {
                                if (p.ws.readyState === WebSocket.OPEN) {
                                    p.ws.send(JSON.stringify({
                                        type: 'party.update',
                                        payload: { players: pty.players.map(pl => ({ username: pl.username, avatar: pl.avatar, isHost: pl.username === pty.host })) }
                                    }));
                                }
                            });
                        }
                        if (pty.players.length < 3) {
                            ws.send(JSON.stringify({
                                type: 'party.error',
                                message: 'Na spustenie párty musia byť minimálne 3 hráči.'
                            }));
                            return;
                        }
                        if (pty.game) {
                            pty.game.cleanup();
                        }
                        if (data.settings) {
                            pty.settings = sanitizePartySettings(data.settings, pty.settings);
                        }
                        pty.state = 'playing';
                        pty.game = new PartyGame(pty);
                        pty.game.start();
                        if (pty.visibility === 'public') {
                            broadcastPublicParties();
                        }
                    }
                }
                break;

            case 'party.answer':
                if (player && player.partyCode) {
                    const pty = activeParties.get(player.partyCode);
                    if (pty && pty.game && pty.state === 'playing') {
                        pty.game.handleAnswer(player.username, data.answer);
                    }
                }
                break;

            case 'party.return_lobby':
                if (player && player.partyCode) {
                    const pty = activeParties.get(player.partyCode);
                    if (pty && pty.host === player.username) {
                        if (pty.game) {
                            pty.game.cleanup();
                            pty.game = null;
                        }
                        pty.state = 'lobby';
                        pty.players.forEach(p => {
                            if (p.ws.readyState === WebSocket.OPEN) {
                                p.ws.send(JSON.stringify({
                                    type: 'party.returned_lobby',
                                    payload: {
                                        visibility: pty.visibility || 'private',
                                        settings: pty.settings,
                                        players: pty.players.map(pl => ({ username: pl.username, avatar: pl.avatar, isHost: pl.username === pty.host }))
                                    }
                                }));
                            }
                        });
                        if (pty.visibility === 'public') {
                            broadcastPublicParties();
                        }
                    }
                }
                break;

            case 'matchmaking.request':
                if (data.username) {
                    registerPresence(ws, data.username, data.avatar);
                    player = ws._player;
                }
                if (!player) {
                    player = new Player(ws, data.username, data.avatar, data.extras || {});
                    ws._player = player;
                }
                if (!player.matchId) {
                    player.ws = ws;
                    if (data.username) player.username = data.username;
                    if (data.avatar) player.avatar = data.avatar;
                    player.score = 0;
                    player.answered = false;
                    player.time = Infinity;
                    player.lastAnswer = null;
                    player.status = '?';
                    tryMatchmaking(player);
                }
                break;
            
            case 'matchmaking.reconnect': {
                if (data.username) {
                    registerPresence(ws, data.username, data.avatar);
                }
                const existingMatch = Array.from(activeMatches.values()).find(m => 
                    m.player1.username === data.username || m.player2.username === data.username
                );
                if (existingMatch) {
                    player = existingMatch.player1.username === data.username ? existingMatch.player1 : existingMatch.player2;
                    player.ws = ws;
                    ws._player = player;
                    
                    const matchData = existingMatch.getMatchData();
                    ws.send(JSON.stringify({
                        type: 'match.found',
                        payload: matchData
                    }));
                    
                    setTimeout(() => {
                        if (existingMatch.ended) return;
                        if (existingMatch.players.every(p => p.status !== '?')) {
                            ws.send(JSON.stringify({
                                type: 'match.update',
                                payload: {
                                    ...existingMatch.getMatchData(),
                                    correctAnswer: existingMatch.questions[Math.max(0, existingMatch.currentQuestionIndex - 1)]?.correct
                                }
                            }));
                        } else {
                            ws.send(JSON.stringify({
                                type: 'match.next_question',
                                payload: existingMatch.getMatchData()
                            }));
                        }
                    }, 100);
                } else {
                    ws.send(JSON.stringify({ type: 'matchmaking.error', message: 'Nenašiel sa aktívny duel na obnovenie.' }));
                }
                break;
            }

            case 'match.answer':
                if (player && player.matchId) {
                    const match = activeMatches.get(player.matchId);
                    if (match) {
                        const timeElapsed = Date.now() - match.currentQuestionStartTime; 
                        if (timeElapsed < QUESTION_DURATION_MS + 500) { 
                             match.handleAnswer(player, data.answer, data.time);
                        }
                    }
                }
                break;
            
            case 'matchmaking.exit':
                if (player) {
                    const index = matchmakingQueue.indexOf(player);
                    if (index > -1) {
                        matchmakingQueue.splice(index, 1);
                    }
                }
                break;
                
            case 'matchmaking.quit_match':
                if (player && player.matchId) {
                    const match = activeMatches.get(player.matchId);
                    if (match) {
                        const opponent = match.player1 === player ? match.player2 : match.player1;
                        if (opponent && opponent.ws && opponent.ws.readyState === WebSocket.OPEN) {
                            const msgText = match.friendly
                                ? `Priateľ <span class="text-sky-500 font-extrabold">${player.username}</span> ukončil priateľský duel.`
                                : `Protihráč <span class="text-sky-500 font-extrabold">${player.username}</span> odstúpil z duelu.`;
                            opponent.ws.send(JSON.stringify({
                                type: 'opponent.disconnect',
                                mode: match.mode,
                                friendly: match.friendly,
                                message: msgText
                            }));
                        }
                        match.cleanup();
                    }
                }
                break;
        }
    });

    ws.on('close', () => {
        leaveParty(ws, player);
        if (player) {
            const index = matchmakingQueue.indexOf(player);
            if (index > -1) {
                matchmakingQueue.splice(index, 1);
            }
            if (player.matchId) {
                const match = activeMatches.get(player.matchId);
                if (match && match.friendly) {
                    const opponent = match.player1 === player ? match.player2 : match.player1;
                    if (opponent && opponent.ws && opponent.ws.readyState === WebSocket.OPEN) {
                        opponent.ws.send(JSON.stringify({
                            type: 'opponent.disconnect',
                            mode: match.mode,
                            friendly: true,
                            message: `Priateľ <span class="text-sky-500 font-extrabold">${player.username}</span> sa odpojil.`
                        }));
                    }
                    match.cleanup();
                }
            }
        }
        unregisterPresence(ws, true);
    });
});

const interval = setInterval(() => {
    wss.clients.forEach((ws) => {
        if (ws.isAlive === false) {
            return ws.terminate();
        }
        ws.isAlive = false;
        ws.ping();
    });
}, 3000);

wss.on('close', () => {
    clearInterval(interval);
});
