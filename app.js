// Virtual File System (VFS)
const fileSystem = {
    '/home/soygeekgirl': {
        type: 'dir',
        contents: {
            'bashCurso': {
                type: 'dir',
                contents: {
                    'nivel1.txt': { type: 'file', content: 'Código secreto: 42\nBugBounty{4lw4ys_ch3ck_txt}\n' },
                    'robots.txt': { type: 'file', content: 'User-agent: *\nDisallow: /admin_portal/' },
                    'clima.sh': { type: 'file', content: '#!/bin/bash\necho "Script de clima simulado"' },
                    'passwords.bak': { type: 'file', content: 'admin:supersecurepassword123\nroot:toor\nsoygeekgirl:alexa123' },
                    'file1.txt': { type: 'file', content: 'Texto original de configuración.' },
                    'file2.txt': { type: 'file', content: 'Texto original de configuración con cambios en puerto 8080.' }
                }
            },
            'README.md': { type: 'file', content: '# Bienvenido a la práctica de Bash\nAprende scripting y herramientas de Bug Bounty.' }
        }
    }
};

let currentPath = '/home/soygeekgirl';
const userName = 'soygeekgirl';
const hostName = 'kali';
let commandHistory = [];
let historyIndex = -1;
let envVars = {}; // Environment Variables
let isReadingInput = false; // State for 'read' command
let readVarName = '';

console.log(String.raw`
   _____             ______          __   _______      __ 
  / ___/____  __  __/ ____/___  ___ / /_ / ____(_)____/ / 
  \__ \/ __ \/ / / / / __/ _ \/ _ \/ //_// / __/ / ___/ / 
 ___/ / /_/ / /_/ / /_/ /  __/  __/,<   / /_/ / / /  / /  
/____/\____/\__, /\____/\___/\___/_/|_| \____/_/_/  /_/   
           /____/                                         
`);

// Levels Content
const levels = [
    {
        id: 1,
        title: "Lección 1: ¿Dónde estoy?",
        description: `
            <p>¡Bienvenido al tutorial de CLI interactivo! Empezaremos con lo más básico.</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Escribe <code>pwd</code> (Print Working Directory) para ver tu ubicación actual.</p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.trim() === 'pwd'
    },
    {
        id: 2,
        title: "Lección 2: Listar archivos",
        description: `
            <p>El comando <code>ls</code> lista el contenido de tu directorio actual.</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Escribe <code>ls</code> para ver los archivos y carpetas.</p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.trim() === 'ls'
    },
    {
        id: 3,
        title: "Lección 3: Navegación",
        description: `
            <p>Usa <code>cd</code> para moverte. Puedes entrar a <code>bashCurso</code> o subir con <code>cd ..</code>.</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Escribe <code>cd bashCurso</code> para entrar al directorio.</p>
            </div>
        `,
        checkCondition: (cmd, output, path) => path === '/home/soygeekgirl/bashCurso'
    },
    {
        id: 4,
        title: "Lección 4: Ver archivos e inyectar variables",
        description: `
            <p>Puedes ver qué hay en un archivo escribiendo <code>cat archivo</code>.</p>
            <p>También puedes guardar variables: <code>SALIDO="Hola"</code> e imprimirlas <code>echo $SALIDO</code>.</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Crea una variable numérica: <code>numA=10</code>.</p>
            </div>
        `,
        checkCondition: (cmd, output, path, vars) => vars['numA'] == '10'
    },
    {
        id: 5,
        title: "Lección 5: Aritmética",
        description: `
            <p>Bash permite evaluar matemáticas fácilmente usando <code>$(( ... ))</code>.</p>
            <p>Ejemplo: <code>echo $((5 + 5))</code></p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Imprime la suma usando tu variable anterior: <code>echo $((numA + 4))</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path) => output.trim() === '14' && cmd.includes('$((')
    },
    {
        id: 6,
        title: "Lección 6: Sustitución de comandos",
        description: `
            <p>A veces quieres guardar el resultado de un comando en una variable. Usamos <code>$(comando)</code>.</p>
            <p>Ejemplo: <code>info=$(uname -a)</code>.</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Guarda tu ruta actual en una variable: <code>ubi=$(pwd)</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path, vars) => vars['ubi'] === '/home/soygeekgirl/bashCurso'
    },
    {
        id: 7,
        title: "Lección 7: Redirección de archivos (>)",
        description: `
            <p>Podemos crear o sobreescribir un archivo con <code>></code>. O añadir al final con <code>>></code>.</p>
            <p>Ejemplo: <code>echo "Hola" > test.txt</code> creará el archivo test.txt en el VFS.</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Escribe: <code>echo "Contraseña123" > secreto.txt</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path) => {
            let node = getDirNode(path);
            return node && node.contents['secreto.txt'] != null;
        }
    },
    {
        id: 8,
        title: "Lección 8: Bug Bounty - Leer archivos",
        description: `
            <p>Antes de buscar, a veces sólo necesitamos ver el contenido de un archivo corto. Para eso sirve <code>cat</code>.</p>
            <p>Ejemplo: <code>cat archivo.txt</code></p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Lee el archivo de contraseñas que hay en este directorio usando: <code>cat passwords.bak</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.startsWith('cat') && cmd.includes('passwords.bak') && output.includes('root')
    },
    {
        id: 9,
        title: "Lección 9: Bug Bounty - Recon (grep)",
        description: `
            <p><code>grep</code> busca texto específico dentro de archivos. Esencial para bug bounty al buscar contraseñas o tokens (secrets).</p>
            <p>Ejemplo: <code>grep "admin" archivo.txt</code></p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Busca al usuario root en ese mismo archivo: <code>grep root passwords.bak</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.startsWith('grep') && output.includes('root:toor')
    },
    {
        id: 10,
        title: "Lección 10: Bug Bounty - Búsqueda (find)",
        description: `
            <p><code>find</code> busca archivos en tu máquina. Formato común: <code>find [ruta] -name [nombre]</code>.</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Encuentra archivos de texto usando: <code>find . -name "*.txt"</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.startsWith('find') && cmd.includes('*.txt')
    },
    {
        id: 11,
        title: "Lección 11: Avanzado - Read Interactivo",
        description: `
            <p>El comando <code>read</code> pide introducir algo por teclado y lo guarda en una variable.</p>
            <p>Podemos usar el flag <code>-p</code> para mostrar un prompt, y <code>-s</code> para ocultar lo que el usuario escribe (como una contraseña).</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Pide una clave oculta y guárdala en una variable usando: <code>read -s -p "Clave:" clave</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path, vars) => cmd.includes('read') && vars['clave'] != null
    },
    {
        id: 12,
        title: "Lección 12: Bug Bounty - Nmap",
        description: `
            <p><code>nmap</code> se usa en Hacking para escanear puertos y ver qué servicios corren en una IP o dominio.</p>
            <p>Banderas útiles: <code>-sV</code> para ver versiones, y <code>-sC</code> para correr scripts por defecto.</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Simula un escaneo: <code>nmap -sC -sV 10.10.10.10</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.startsWith('nmap')
    },
    {
        id: 13,
        title: "Lección 13: Bug Bounty - Reverse Shells",
        description: `
            <p>Cuando hackeas una máquina (ej. en HackTheBox), tu objetivo es obligar a que la máquina vulnerable se conecte a ti. Esto se llama <strong>Reverse Shell</strong>.</p>
            <p>En tu ordenador configuras a <code>nc</code> (Netcat) para que escuche en un puerto: <code>nc -lvnp 4444</code>.</p>
            <p>Luego configuras a la víctima para que ejecute bash conectándose a tu IP.</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Pon tu máquina a escuchar simulando un ataque: <code>nc -lvnp 4444</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.startsWith('nc') && cmd.includes('-lvnp')
    },
    {
        id: 14,
        title: "Lección 14: Bug Bounty - Escalada de Privilegios (sudo)",
        description: `
            <p>Una vez dentro de la máquina víctima, normalmente serás un usuario de bajos privilegios. Necesitas hacerte root.</p>
            <p>El comando <code>sudo -l</code> te lista qué programas puedes ejecutar con privilegios (como root).</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Escribe <code>sudo -l</code> para ver qué podemos ejecutar.</p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.trim() === 'sudo -l'
    },
    {
        id: 15,
        title: "Lección 15: Bug Bounty - Sudo impersonation",
        description: `
            <p>Si sudo te permite ejecutar un comando como otro usuario, puedes usar <code>sudo -u [usuario] comando</code>.</p>
            <p>Para saltar a una shell interactiva como root directamente, se usa a menudo <code>sudo -u root -i</code> o <code>sudo su</code>.</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Conviértete en root usando: <code>sudo -u root -i</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.includes('sudo -u root') || cmd === 'sudo su'
    },
    {
        id: 16,
        title: "Lección 16: El Agujero Negro (/dev/null)",
        description: `
            <p>A veces al investigar, comandos como <code>find</code> sueltan muchos errores "Permiso denegado".</p>
            <p>Para esconder los errores, rediriges la salida de errores (descriptor 2) hacia la nada (<code>/dev/null</code>).</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Redirige errores así: <code>find / -name "flag.txt" 2>/dev/null</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.includes('2>/dev/null')
    },
    {
        id: 17,
        title: "Lección 17: Comparación Archivos (diff)",
        description: `
            <p>Cuando haces auditorías puede que quieras comparar configuraciones. <code>diff</code> muestra qué líneas han cambiado entre 2 archivos.</p>
            <p>Ejemplo: <code>diff configA configB</code></p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Compara los dos archivos creados para ti: <code>diff file1.txt file2.txt</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.startsWith('diff') && cmd.includes('file1.txt') && cmd.includes('file2.txt')
    },
    {
        id: 18,
        title: "Lección 18: Rompiendo Hashes",
        description: `
            <p>Si encuentras algo como <code>$1$abc$xyz</code> en Linux (por ej. en <code>/etc/shadow</code>), es un hash.</p>
            <p>Herramientas como <code>hash-identifier</code> o <code>hashid</code> analizan la estructura del texto y te dicen qué tipo de cifrado es (MD5, SHA256, etc.).</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Ejecuta: <code>hash-identifier</code> para iniciar la herramienta y sigue las instrucciones para salir.</p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.startsWith('hash-identifier') || cmd.startsWith('hashid')
    },
    {
        id: 19,
        title: "Lección 19: Persistencia y Tareas (cron)",
        description: `
            <p>En Pentesting comprobamos las tareas que se ejecutan solas cada hora buscando huecos de seguridad. Esto se configura con Cron.</p>
            <p>Tienen 5 campos: <code>Mínuto Hora Día Mes DíaSemana Comando</code>.</p>
            <p>Usa <code>crontab -l</code> para listar tus cronjobs o revisa <code>cat /etc/cron.d</code>.</p>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Ve tus tareas programadas con: <code>crontab -l</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.trim() === 'crontab -l'
    },
    {
        id: 20,
        title: "Lección 20: Networking Supremo (cURL)",
        description: `
            <p><code>curl</code> transfiere datos mediante URLs. Es vital en hacking web y APIs.</p>
            <p>Ejemplos:</p>
            <ul>
                <li>Descargar: <code>curl -O inlanefreight.com/index.html</code></li>
                <li>Mandar datos (POST): <code>curl -X POST -d "user=admin" http://ip/api</code></li>
            </ul>
            <div class="objective-box">
                <h3>Objetivo</h3>
                <p>Simula robar un archivo ejecutando: <code>curl http://victima.com/api/key.json</code></p>
            </div>
        `,
        checkCondition: (cmd, output, path) => cmd.startsWith('curl') && cmd.includes('http')
    }
];

let currentLevelIndex = 0;

// DOM Elements
const inputEl = document.getElementById('cmd-input');
const outputContainer = document.getElementById('output-container');
const promptEl = document.getElementById('prompt');
const terminalBody = document.getElementById('terminal-body');

// UI Elements
const lessonTitleEl = document.getElementById('lesson-title');
const lessonDescEl = document.getElementById('lesson-description');
const levelSelector = document.getElementById('level-selector');
const progressBar = document.getElementById('progress-bar');

const btnTerminal = document.getElementById('btn-terminal');
const btnWiki = document.getElementById('btn-wiki');
const btnWikiHardware = document.getElementById('btn-wiki-hardware');
const btnWikiMalware = document.getElementById('btn-wiki-malware');
const btnDorks = document.getElementById('btn-dorks');
const btnToolkit = document.getElementById('btn-toolkit');
const appTerminal = document.getElementById('app-terminal');
const appWiki = document.getElementById('app-wiki');
const appDorks = document.getElementById('app-dorks');
const appToolkit = document.getElementById('app-toolkit');

let currentWikiTopic = 'bugbounty'; // 'bugbounty', 'hardware', 'malware'

// Wiki Elements
const wikiCategoriesEl = document.getElementById('wiki-categories');
const wikiBodyEl = document.getElementById('wiki-body');
const wikiSearchEl = document.getElementById('wiki-search');

// Multimedia Slider Logic
const sliderData = {
    glossary: {
        title: "Glosario Cyber",
        path: "./SLIDER_AND_CARDS/GLOSARIO%20CYBER/",
        total: 26,
        ext: "png"
    },
    curl: {
        title: "cURL Cards",
        path: "./SLIDER_AND_CARDS/cURL%20CARDS/",
        total: 16,
        ext: "png"
    },
    spi: {
        title: "Intro SPI",
        path: "./SLIDER_AND_CARDS/INTRO_PROTOCOLO_SPI/",
        total: 24,
        ext: "svg"
    }
};

let currentSliderType = 'glossary';
let currentSliderIndex = 1;

function updateSlider() {
    const data = sliderData[currentSliderType];
    const imgElement = document.getElementById('slider-img');
    const counterElement = document.getElementById('slider-counter');
    if (!imgElement) return;

    imgElement.style.opacity = 0;
    setTimeout(() => {
        imgElement.src = `${data.path}${currentSliderIndex}.${data.ext}`;
        counterElement.textContent = `${currentSliderIndex} / ${data.total}`;
        imgElement.style.opacity = 1;
    }, 200);
}

function initSlider() {
    const btnPrev = document.getElementById('slider-prev');
    const btnNext = document.getElementById('slider-next');
    const tabBtns = document.querySelectorAll('.slider-tab-btn');

    if (btnPrev && btnNext) {
        btnPrev.addEventListener('click', () => {
            const total = sliderData[currentSliderType].total;
            currentSliderIndex = (currentSliderIndex === 1) ? total : currentSliderIndex - 1;
            updateSlider();
        });

        btnNext.addEventListener('click', () => {
            const total = sliderData[currentSliderType].total;
            currentSliderIndex = (currentSliderIndex === total) ? 1 : currentSliderIndex + 1;
            updateSlider();
        });
    }

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentSliderType = btn.dataset.type;
            currentSliderIndex = 1;
            updateSlider();
        });
    });

    if (document.getElementById('slider-img')) updateSlider();
}

function init() {
    // Initialize i18next
    if (typeof i18next !== 'undefined' && typeof resources !== 'undefined') {
        i18next.init({
            lng: 'es',
            fallbackLng: 'en',
            resources: resources
        }).then(function(t) {
            updateUI();
        });
        
        document.getElementById('lang-select').addEventListener('change', (e) => {
            i18next.changeLanguage(e.target.value).then(() => {
                updateUI();
                // If specific dynamic content is open, re-render it
                if (currentWikiTopic && appWiki.style.display !== 'none') {
                    switchWikiContext(currentWikiTopic);
                }
                if (appDorks.style.display !== 'none') {
                    // re-render dorks header
                    const dorksTitleEl = document.getElementById('dorks-title');
                    const dorksDescEl = document.getElementById('dorks-desc');
                    if(dorksTitleEl) dorksTitleEl.textContent = i18next.t('dorks.title') + currentPlatform.charAt(0).toUpperCase() + currentPlatform.slice(1);
                    if(dorksDescEl) dorksDescEl.textContent = i18next.t('dorks.desc.' + currentPlatform);
                }
            });
        });
    }

    initLevelSelector();
    initDock();
    initWiki();
    initDorks();
    initToolkit();
    initSlider(); // Added
    loadLevel(currentLevelIndex);
    updatePrompt();
    inputEl.addEventListener('keydown', handleInput);
    terminalBody.addEventListener('click', () => inputEl.focus());
    // Removed updateTime calls causing ReferenceError
}

function updateUI() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        el.textContent = i18next.t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        el.placeholder = i18next.t(el.getAttribute('data-i18n-placeholder'));
    });
}

function initLevelSelector() {
    levelSelector.innerHTML = '';
    levels.forEach((l, index) => {
        const opt = document.createElement('option');
        opt.value = index;
        opt.textContent = l.title;
        levelSelector.appendChild(opt);
    });

    levelSelector.addEventListener('change', (e) => {
        currentLevelIndex = parseInt(e.target.value);
        loadLevel(currentLevelIndex);
        inputEl.focus();
    });
}

const hideAllApps = () => {
    document.querySelectorAll('.app-container').forEach(app => {
        app.style.display = 'none';
        app.classList.remove('active-app');
    });
    document.querySelectorAll('.dock-btn').forEach(btn => {
        btn.classList.remove('active');
    });
};

function initDock() {
    const apps = {
        'btn-terminal': { id: 'app-terminal', focus: 'cmd-input' },
        'btn-wiki': { id: 'app-wiki', topic: 'bugbounty' },
        'btn-wiki-hardware': { id: 'app-wiki', topic: 'hardware' },
        'btn-wiki-malware': { id: 'app-wiki', topic: 'malware' },
        'btn-dorks': { id: 'app-dorks', focus: 'dork-target' },
        'btn-toolkit': { id: 'app-toolkit', focus: 'toolkit-input' },
        'btn-slider': { id: 'app-slider' }
    };

    Object.keys(apps).forEach(btnId => {
        const btn = document.getElementById(btnId);
        if (btn) {
            btn.addEventListener('click', () => {
                hideAllApps();
                btn.classList.add('active');
                
                const config = apps[btnId];
                const appEl = document.getElementById(config.id);
                appEl.style.display = (config.id === 'app-terminal') ? 'flex' : 'block';
                appEl.classList.add('active-app');

                if (config.topic) {
                    switchWikiContext(config.topic);
                }

                if (config.focus) {
                    const focusEl = document.getElementById(config.focus);
                    if (focusEl) focusEl.focus();
                }
            });
        }
    });
}

function switchWikiContext(topic) {
    hideAllApps();
    appWiki.style.display = 'flex';
    currentWikiTopic = topic;
    
    // Update active state in dock
    if (topic === 'bugbounty') btnWiki.classList.add('active');
    else if (topic === 'hardware') btnWikiHardware.classList.add('active');
    else if (topic === 'malware') btnWikiMalware.classList.add('active');

    // Reset search
    wikiSearchEl.value = '';
    
    // Welcome message changes based on topic
    const welcome = document.querySelector('.wiki-welcome');
    if (welcome) {
        let tTitle = 'wiki.welcome.title.bugbounty';
        let tDesc = 'wiki.welcome.desc.bugbounty';
        
        if (topic === 'hardware') {
            tTitle = 'wiki.welcome.title.hardware';
            tDesc = 'wiki.welcome.desc.hardware';
        } else if (topic === 'malware') {
            tTitle = 'wiki.welcome.title.malware';
            tDesc = 'wiki.welcome.desc.malware';
        }

        const titleText = typeof i18next !== 'undefined' ? i18next.t(tTitle) : (topic === 'hardware' ? '🛠️ Hardware Hacking Wiki' : topic === 'malware' ? '🦠 Malware Analysis Wiki' : '📖 Bug Bounty Hub');
        const descText = typeof i18next !== 'undefined' ? i18next.t(tDesc) : 'Bienvenido.';
        
        welcome.innerHTML = `<h1>${titleText}</h1><p>${descText}</p>`;
    } else {
         wikiBodyEl.innerHTML = '<div class="wiki-welcome"><h1>Cargando...</h1></div>';
    }

    if (typeof notesDatabase !== 'undefined') {
        const lang = (typeof i18next !== 'undefined' && i18next.language) ? i18next.language.split('-')[0] : 'es';
        const dbLang = notesDatabase[lang] ? lang : 'es';
        if (notesDatabase[dbLang] && notesDatabase[dbLang][topic]) {
            renderWikiSidebar(notesDatabase[dbLang][topic]);
        }
    }
}

function initWiki() {
    if (typeof notesDatabase === 'undefined') return;
    
    const getLang = () => (typeof i18next !== 'undefined' && i18next.language) ? i18next.language.split('-')[0] : 'es';
    const getDB = (topic) => {
        const lang = getLang();
        const dbLang = notesDatabase[lang] ? lang : 'es';
        return notesDatabase[dbLang] && notesDatabase[dbLang][topic] ? notesDatabase[dbLang][topic] : [];
    };
    
    // Default initial view
    const initialDB = getDB(currentWikiTopic);
    if (initialDB.length > 0) {
        renderWikiSidebar(initialDB);
    }

    wikiSearchEl.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const fullDB = getDB(currentWikiTopic);
        
        const filteredDB = fullDB.map(cat => {
            const matchedNotes = cat.notes.filter(n => n.title.toLowerCase().includes(term));
            return { ...cat, notes: matchedNotes };
        }).filter(cat => cat.notes.length > 0);
        
        renderWikiSidebar(filteredDB);
    });
}

function renderWikiSidebar(db) {
    wikiCategoriesEl.innerHTML = '';
    
    db.forEach(cat => {
        const catDiv = document.createElement('div');
        catDiv.className = 'wiki-category';
        
        const catTitle = document.createElement('div');
        catTitle.className = 'wiki-category-title';
        catTitle.textContent = cat.folder;
        catDiv.appendChild(catTitle);
        
        cat.notes.forEach(note => {
            const noteLink = document.createElement('a');
            noteLink.className = 'wiki-note-link';
            noteLink.textContent = note.title;
            noteLink.addEventListener('click', () => {
                document.querySelectorAll('.wiki-note-link').forEach(l => l.classList.remove('active'));
                noteLink.classList.add('active');
                renderWikiNote(note);
            });
            catDiv.appendChild(noteLink);
        });
        
        wikiCategoriesEl.appendChild(catDiv);
    });
}

function renderWikiNote(note) {
    let processedContent = onboardingFilter(note.title, note.content);

    // Attempt to use marked.js if available, otherwise just use plaintext
    if (typeof marked !== 'undefined') {
        wikiBodyEl.innerHTML = marked.parse(processedContent);
        // Aplicar clases especiales a las tablas generadas por marked
        const tables = wikiBodyEl.querySelectorAll('table');
        tables.forEach(table => table.classList.add('wiki-table'));
        
        // Make all links open in a new tab securely
        const links = wikiBodyEl.querySelectorAll('a');
        links.forEach(link => {
            link.setAttribute('target', '_blank');
            link.setAttribute('rel', 'noopener noreferrer');
        });
    } else {
        const pre = document.createElement('pre');
        pre.textContent = processedContent;
        wikiBodyEl.innerHTML = '';
        wikiBodyEl.appendChild(pre);
    }
}

// Filtro interactivo de Onboarding para limpiar imágenes rotas y agregar contexto paso a paso
function onboardingFilter(title, content) {
    if (!content) return "";
    let text = content;

    // 1. Reemplazar imágenes de Obsidian rotas por contexto interactivo
    text = text.replace(/!\[\[Pasted image [^\]]+\]\]/g, 
        "\n> 📸 **Paso Visual:** *Imagina aquí una captura de pantalla del resultado visible en Burp Suite o el Navegador tras enviar la carga útil.* \n> ✅ **Objetivo:** Verifica si el servidor arroja un error 500, si la carga temporal falla (Time-Blind), o si obtienes datos sensibles.\n");

    // 2. Mejorar la presentación visual de bloques de código sueltos tipo HTTP
    text = text.replace(/```\nPOST/g, "#### 📡 Paso Activo: Modificar Petición POST\n```http\nPOST");
    text = text.replace(/```\nGET/g, "#### 📡 Paso Activo: Modificar Petición GET\n```http\nGET");
    text = text.replace(/```\n</g, "#### 💻 Paso Activo: Inyectar el Siguiente Payload\n```html\n<");

    // 3. Si el texto es muy corto o es un simple volcado de código (y no tiene pasos explícitos)
    const lower = text.toLowerCase();
    if (!lower.includes("paso 1") && !lower.includes("##") && text.length < 500) {
        let onBoardingHeader = `### 🚀 Guía Práctica: ${title}\n\n> 💡 **Tip de Onboarding:** Estás viendo una técnica específica. Para reproducirla con éxito, intercepta la petición vulnerable en Burp Suite, inyecta los payloads detallados abajo y analiza los cambios en la respuesta del servidor.\n\n---\n\n`;
        text = onBoardingHeader + text;
    }

    return text;
}

// DORKS APP LOGIC
const dorksData = {
    google: [
        { title: "Directory Listing", icon: "📁", desc: "Encuentra directorios abiertos sin index.html (Index Of).", query: "site:{target} intitle:index.of" },
        { title: "Archivos de Configuración", icon: "⚙️", desc: "Busca archivos expuestos de configuración env, xml, json.", query: "site:{target} ext:xml | ext:conf | ext:cnf | ext:reg | ext:inf | ext:rdp | ext:cfg | ext:txt | ext:ora | ext:ini" },
        { title: "Bases de Datos", icon: "🗄️", desc: "Encuentra volcados de base de datos SQL o SQLite.", query: "site:{target} ext:sql | ext:dbf | ext:mdb" },
        { title: "WordPress Sensible", icon: "📝", desc: "Busca carpetas sensibles de un sitio WordPress.", query: "site:{target} inurl:wp- | inurl:wp-content | inurl:plugins | inurl:uploads | inurl:themes | inurl:download" },
        { title: "Archivos Log", icon: "📜", desc: "Encuentra archivos de registro que puedan fugar errores o paths.", query: "site:{target} ext:log" },
        { title: "Copias de Seguridad", icon: "📦", desc: "Busca backups antiguos u olvidados.", query: "site:{target} ext:bkf | ext:bkp | ext:bak | ext:old | ext:backup" },
        { title: "Paneles de Login", icon: "🔑", desc: "Identifica portales ocultos administrativos.", query: "site:{target} inurl:login | intitle:login | inurl:admin | inurl:dashboard" },
        { title: "Documentos Públicos", icon: "📄", desc: "Busca documentos ofimáticos expuestos.", query: "site:{target} ext:doc | ext:docx | ext:odt | ext:pdf | ext:rtf | ext:sxw | ext:psw | ext:ppt | ext:pptx | ext:pps | ext:csv" },
        { title: "Variables de Entorno", icon: "🔐", desc: "Fugas letales como archivos .env.", query: "site:{target} ext:env | intext:DB_PASSWORD | intext:AWS_ACCESS_KEY" },
        { title: "Código Fuente (Git)", icon: "🐙", desc: "Exposición de carpetas ocultas de Git.", query: "site:{target} inurl:/.git" }
    ],
    shodan: [
        { title: "Jenkins Dashboard", icon: "🏗️", desc: "Busca instancias de Jenkins expuestas.", query: "ssl:{target} title:\"Dashboard [Jenkins]\"" },
        { title: "Jenkins Script Console", icon: "🐚", desc: "Acceso crítico a la consola de scripts de Jenkins.", query: "ssl:{target} title:\"Script Console [Jenkins]\"" },
        { title: "Grafana", icon: "📊", desc: "Encuentra paneles de Grafana.", query: "ssl:{target} title:\"Grafana\"" },
        { title: "Apache Solr", icon: "🔍", desc: "Busca instancias de Apache Solr expuestas.", query: "ssl:{target} title:\"Apache Solr\"" },
        { title: "VMware vCenter", icon: "☁️", desc: "Identifica paneles de VMware vCenter.", query: "ssl:{target} title:\"VMware vCenter\"" },
        { title: "Citrix Gateway", icon: "🛡️", desc: "Encuentra portales de Citrix Gateway.", query: "ssl:{target} title:\"Citrix Gateway\"" },
        { title: "ManageEngine", icon: "⚙️", desc: "Servidores de ManageEngine expuestos.", query: "ssl:{target} title:\"ManageEngine\"" },
        { title: "Zimbra Web Client", icon: "📧", desc: "Instancias de Zimbra Collaboration Suite.", query: "ssl:{target} title:\"Zimbra Web Client Sign In\"" },
        { title: "Openfire Admin", icon: "🔥", desc: "Consola de administración de Openfire.", query: "ssl:{target} title:\"Openfire Admin Console\"" },
        { title: "Sophos Mobile", icon: "📱", desc: "Paneles de gestión Sophos Mobile.", query: "ssl:{target} title:\"Sophos Mobile\"" },
        { title: "FreePBX Admin", icon: "📞", desc: "Consola de FreePBX.", query: "ssl:{target} title:\"FreePBX Administration\"" },
        { title: "CrushFTP", icon: "📁", desc: "Servidores CrushFTP Web Interface.", query: "ssl:{target} title:\"CrushFTP WebInterface\"" },
        { title: "Strapi Admin", icon: "🚀", desc: "CMS Strapi expuesto.", query: "ssl:{target} title:\"Welcome to your Strapi app\"" },
        { title: "Outlook Web", icon: "📬", desc: "Paneles de Outlook Exchange.", query: "ssl:{target} title:\"Outlook Exchange\"" },
        { title: "cPanel API", icon: "🔧", desc: "Códigos de API de cPanel.", query: "ssl:{target} title:\"cPanel - API Codes\"" },
        { title: "vBulletin Power", icon: "💬", desc: "Foros vBulletin.", query: "ssl:{target} title:\"Powered by vBulletin\"" },
        { title: "Traefik Dashboard", icon: "🚦", desc: "Dashboard del proxy Traefik.", query: "ssl:{target} title:\"Traefik\"" },
        { title: "Argo CD Panel", icon: "🐙", desc: "Consola de Argo CD.", query: "ssl:{target} title:\"Argo CD\"" },
        { title: "phpMyAdmin", icon: "🗄️", desc: "Busca paneles de phpMyAdmin expuestos.", query: "ssl:{target} title:\"phpMyAdmin\"" },
        { title: "GitLab", icon: "🦊", desc: "Encuentra servidores GitLab públicos.", query: "ssl:{target} title:\"GitLab\"" },
        { title: "Kibana", icon: "📈", desc: "Visualizadores de logs de Elastic.", query: "ssl:{target} title:\"Kibana\"" },
        { title: "Webmin", icon: "⚙️", desc: "Herramienta de administración Linux vía web.", query: "ssl:{target} title:\"Webmin\"" }
    ],
    censys: [
        { title: "Jenkins Exposed", icon: "🏗️", desc: "Instancias de Jenkins vía Censys.", query: "web.cert.parsed.subject.common_name:\"{target}\" and web.endpoints.http.html_title=\"Dashboard [Jenkins]\"" },
        { title: "Grafana Panel", icon: "📊", desc: "Paneles de Grafana detectados por certificado.", query: "web.cert.parsed.subject.common_name:\"{target}\" and web.endpoints.http.html_title=\"Grafana\"" },
        { title: "Solr Admin", icon: "🔍", desc: "Instancias de Solr detectadas por Censys.", query: "web.cert.parsed.subject.common_name:\"{target}\" and web.endpoints.http.html_title=\"Solr Admin\"" },
        { title: "GitLab Instance", icon: "🦊", desc: "Servidores GitLab detectados por certificado.", query: "web.cert.parsed.subject.common_name:\"{target}\" and web.endpoints.http.html_title=\"GitLab\"" },
        { title: "Spring Boot Error Page", icon: "🍃", desc: "Páginas de error de Spring Boot (fuga de información).", query: "web.cert.parsed.subject.common_name:\"{target}\" and web.endpoints.http.html_title=\"Whitelabel Error Page\"" }
    ],
    fofa: [
        { title: "Jenkins FOFA", icon: "🏗️", desc: "Busca Jenkins usando dorks de FOFA.", query: "cert.subject.cn=\"{target}\" && title=\"Dashboard [Jenkins]\"" },
        { title: "Grafana FOFA", icon: "📊", desc: "Paneles de Grafana.", query: "cert.subject.cn=\"{target}\" && title=\"Grafana\"" },
        { title: "Apache Tomcat", icon: "🐱", desc: "Servidores Tomcat.", query: "cert.subject.cn=\"{target}\" && title=\"Apache Tomcat\"" },
        { title: "Oracle Sign-in", icon: "🧥", desc: "Paneles de Oracle PeopleSoft.", query: "cert.subject.cn=\"{target}\" && title=\"Oracle PeopleSoft Sign-in\"" },
        { title: "vRealize Operations", icon: "🏢", desc: "Paneles de VMware vRealize.", query: "cert.subject.cn=\"{target}\" && title=\"vRealize Operations Tenant App\"" },
        { title: "ManageEngine Desk", icon: "🖥️", desc: "ManageEngine Desktop Central.", query: "cert.subject.cn=\"{target}\" && title=\"ManageEngine Desktop Central 10\"" },
        { title: "Cacti Login", icon: "🌵", desc: "Encuentra paneles de monitoreo Cacti.", query: "cert.subject.cn=\"{target}\" && title=\"Login to Cacti\"" },
        { title: "Zabbix Server", icon: "📡", desc: "Encuentra instancias de monitoreo Zabbix.", query: "cert.subject.cn=\"{target}\" && title=\"Zabbix-Server\"" },
        { title: "Argo CD", icon: "🚀", desc: "Paneles de despliegue continuo Argo.", query: "cert.subject.cn=\"{target}\" && title=\"Argo CD\"" }
    ],
    github: [
        { title: "API Keys", icon: "🗝️", desc: "Busca llaves de API filtradas en el código.", query: "\"{target}\" api_key" },
        { title: "Password Leak", icon: "🔐", desc: "Busca contraseñas hardcoreadas.", query: "\"{target}\" password" },
        { title: "Environment Files", icon: "📄", desc: "Busca archivos .env expuestos.", query: "filename:.env \"{target}\"" },
        { title: "Private Keys", icon: "🔑", desc: "Busca archivos PEM de llaves privadas.", query: "extension:pem \"{target}\" private" }
    ]
};

let currentPlatform = 'google';

function initDorks() {
    const grid = document.getElementById('dorks-grid');
    const targetInput = document.getElementById('dork-target');
    const platformBtns = document.querySelectorAll('.platform-btn');
    const dorksTitleEl = document.getElementById('dorks-title');
    const dorksDescEl = document.getElementById('dorks-desc');

    const renderDorks = (platform) => {
        grid.innerHTML = '';
        currentPlatform = platform;

        // Actualizar UI activa en botones
        platformBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.platform === platform);
        });

        // Actualizar textos cabecera
        const platformNames = {
            google: "Google Dorks",
            shodan: "Shodan Queries",
            censys: "Censys Search",
            fofa: "FOFA Assets",
            github: "GitHub Secret Search"
        };

        let tTitle = typeof i18next !== 'undefined' ? i18next.t('dorks.title') : '🔍 Reconocimiento con ';
        let tDesc = typeof i18next !== 'undefined' ? i18next.t('dorks.desc.' + platform) : platformDescs[platform];

        dorksTitleEl.textContent = tTitle + platformNames[platform];
        dorksDescEl.textContent = tDesc;

        const data = dorksData[platform] || [];
        data.forEach(dork => {
            const card = document.createElement('div');
            card.className = 'dork-card';
            card.innerHTML = `
                <div class="dork-title">${dork.icon} ${dork.title}</div>
                <div class="dork-desc">${dork.desc}</div>
                <div class="dork-code">${dork.query}</div>
            `;
            
            card.addEventListener('click', () => {
                let target = targetInput.value.trim();
                if (!target) {
                    target = "example.com";
                    targetInput.focus();
                }
                
                const finalQuery = dork.query.replace(/{target}/g, target);
                let url = '';

                switch(platform) {
                    case 'google':
                        url = `https://www.google.com/search?q=${encodeURIComponent(finalQuery)}`;
                        break;
                    case 'shodan':
                        url = `https://www.shodan.io/search?query=${encodeURIComponent(finalQuery)}`;
                        break;
                    case 'censys':
                        url = `https://search.censys.io/search?q=${encodeURIComponent(finalQuery)}`;
                        break;
                    case 'fofa':
                        // FOFA prefiere base64 para la query completa o usa qbase64 param
                        const b64Query = btoa(finalQuery);
                        url = `https://fofa.info/result?qbase64=${encodeURIComponent(b64Query)}`;
                        break;
                    case 'github':
                        url = `https://github.com/search?q=${encodeURIComponent(finalQuery)}&type=code`;
                        break;
                }
                
                window.open(url, '_blank');
            });

            grid.appendChild(card);
        });
    };

    // Event listeners para cambio de plataforma
    platformBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            renderDorks(btn.dataset.platform);
        });
    });

    // Renderizado inicial
    renderDorks('google');
}

function initToolkit() {
    const input = document.getElementById('toolkit-input');
    const output = document.getElementById('toolkit-output');

    document.getElementById('btn-b64-enc').addEventListener('click', () => {
        try {
            output.value = btoa(input.value);
            output.classList.remove('error');
        } catch (e) {
            output.value = "Error: Input contains invalid characters for Base64 encoding.";
        }
    });

    document.getElementById('btn-b64-dec').addEventListener('click', () => {
        try {
            output.value = atob(input.value.trim());
        } catch (e) {
            output.value = "Error: Invalid Base64 string.";
        }
    });

    document.getElementById('btn-url-enc').addEventListener('click', () => {
        output.value = encodeURIComponent(input.value);
    });

    document.getElementById('btn-url-dec').addEventListener('click', () => {
        try {
            output.value = decodeURIComponent(input.value);
        } catch (e) {
            output.value = "Error: Invalid URL encoding.";
        }
    });

    document.getElementById('btn-jwt-dec').addEventListener('click', () => {
        const token = input.value.trim();
        const parts = token.split('.');
        if (parts.length !== 3) {
            output.value = "Error: El formato no parece ser un token JWT válido (Header.Payload.Signature).";
            return;
        }

        try {
            // Decodificamos de base64url estándar a utf-8 JSON texto
            const header = JSON.parse(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
            const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
            
            output.value = "=== HEADER ===\n" + JSON.stringify(header, null, 2) + 
                           "\n\n=== PAYLOAD ===\n" + JSON.stringify(payload, null, 2) + 
                           "\n\n=== SIGNATURE ===\n(No se puede decodificar, pertenece a la validación del servidor)\n" + parts[2];
        } catch (e) {
            output.value = "Error parseando el JWT. Asegúrate de que sea un Base64 válido.";
        }
    });
}

function updatePrompt() {
    if (isReadingInput) {
        // If we are waiting for 'read'
        promptEl.innerHTML = ``;
        return;
    }
    const displayPath = currentPath.replace('/home/soygeekgirl', '~');
    promptEl.innerHTML = `
        <span class="prompt-env">┌──(</span><span class="prompt-user">${userName}㉿${hostName}</span><span class="prompt-env">)-[</span><span class="prompt-dir">${displayPath}</span><span class="prompt-env">]</span><br>
        <span class="prompt-env">└─</span><span class="prompt-user">$</span>
    `;
}

function loadLevel(index) {
    if (index >= levels.length) {
        lessonTitleEl.textContent = "¡Felicidades Hacker!";
        lessonDescEl.innerHTML = "<p>Completaste la introducción al scripting y Bug Bounty. Tienes total libertad para jugar en esta terminal virtual.</p>";
        progressBar.style.width = '100%';
        return;
    }
    const level = levels[index];
    lessonTitleEl.textContent = level.title;
    
    lessonDescEl.style.opacity = 0;
    setTimeout(() => {
        lessonDescEl.innerHTML = level.description;
        levelSelector.value = index;
        progressBar.style.width = `${(index / levels.length) * 100}%`;
        lessonDescEl.style.opacity = 1;
    }, 300);
}

function printOutput(text, isHTML = false, cssClass = 'output-line animate-in') {
    if (text === "") return;
    const line = document.createElement('div');
    line.className = cssClass;
    if (isHTML) {
        line.innerHTML = text;
    } else {
        line.textContent = text;
    }
    outputContainer.appendChild(line);
    scrollToBottom();
}

function printPromptWithCommand(cmd) {
    if (isReadingInput) {
        const line = document.createElement('div');
        line.className = 'input-line animate-in';
        line.innerHTML = `<span>${cmd}</span>`;
        outputContainer.appendChild(line);
        return;
    }
    const displayPath = currentPath.replace('/home/soygeekgirl', '~');
    const promptHTML = `
        <span class="prompt-env">┌──(</span><span class="prompt-user">${userName}㉿${hostName}</span><span class="prompt-env">)-[</span><span class="prompt-dir">${displayPath}</span><span class="prompt-env">]</span><br>
        <span class="prompt-env">└─</span><span class="prompt-user">$</span>
    `;
    const line = document.createElement('div');
    line.className = 'input-line animate-in';
    line.innerHTML = `<span class="prompt">${promptHTML}</span><span>${cmd}</span>`;
    outputContainer.appendChild(line);
}

function scrollToBottom() {
    terminalBody.scrollTop = terminalBody.scrollHeight;
}

function handleInput(e) {
    if (e.key === 'Enter') {
        const cmd = inputEl.value;
        inputEl.value = '';
        
        if (cmd.trim() !== '' && !isReadingInput) {
            commandHistory.push(cmd);
            historyIndex = commandHistory.length;
        }

        printPromptWithCommand(cmd);

        if (isReadingInput) {
            envVars[readVarName] = cmd;
            isReadingInput = false;
            updatePrompt();
            scrollToBottom();
            return;
        }

        const output = parseAndExecute(cmd);
        updatePrompt();
        scrollToBottom();
        checkLevel(cmd, output, currentPath, envVars);
    } else if (e.key === 'ArrowUp' && !isReadingInput) {
        e.preventDefault();
        if (historyIndex > 0) {
            historyIndex--;
            inputEl.value = commandHistory[historyIndex];
        }
    } else if (e.key === 'ArrowDown' && !isReadingInput) {
        e.preventDefault();
        if (historyIndex < commandHistory.length - 1) {
            historyIndex++;
            inputEl.value = commandHistory[historyIndex];
        } else {
            historyIndex = commandHistory.length;
            inputEl.value = '';
        }
    }
}

// Emulates a very basic bash parser
function parseAndExecute(rawCmd) {
    let resolvedCmd = rawCmd;
    
    // 0. Redirection > and >> parsing
    let redirectFile = null;
    let appendRedirect = false;
    let redirectMatch = resolvedCmd.match(/(.*?)(\s*>>?\s*)(.+)/);
    if (redirectMatch && !resolvedCmd.includes("echo $")) {
        resolvedCmd = redirectMatch[1];
        appendRedirect = redirectMatch[2].includes('>>');
        redirectFile = redirectMatch[3].trim().replace(/^["']|["']$/g, '');
    }
    
    // 1. Arithmetic Expansion: $(( ... ))
    const mathMatch = resolvedCmd.match(/\$\(\((.*?)\)\)/);
    if (mathMatch) {
        try {
            // Replace vars in math
            let mathExpr = mathMatch[1];
            for (const [key, value] of Object.entries(envVars)) {
                mathExpr = mathExpr.replace(new RegExp(`\\b${key}\\b`, 'g'), value);
            }
            const result = eval(mathExpr); // Only allowed in simple calculator simulator context
            resolvedCmd = resolvedCmd.replace(mathMatch[0], result);
        } catch(e) {
            return `bash: ${mathMatch[1]}: error de sintaxis`;
        }
    }

    // 2. Command Substitution $(cmd)
    const subscmdMatch = resolvedCmd.match(/\$\((.*?)\)/);
    if (subscmdMatch) {
       let subOut = executeSingleCommand(subscmdMatch[1], false);
       resolvedCmd = resolvedCmd.replace(subscmdMatch[0], subOut.replace(/\n/g, ' '));
    }
    
    // 3. Substitute Environment Variables $VAR
    for (const [key, value] of Object.entries(envVars)) {
        resolvedCmd = resolvedCmd.replace(new RegExp(`\\$${key}\\b`, 'g'), value);
    }
    
    resolvedCmd = resolvedCmd.trim();

    // Variable Assignment (e.g. NUM=5)
    const varAssignMatch = resolvedCmd.match(/^([a-zA-Z_]+)=(.*)$/);
    if (varAssignMatch) {
        let val = varAssignMatch[2].replace(/^["']|["']$/g, '');
        envVars[varAssignMatch[1]] = val;
        return "";
    }

    // Single command execution
    let finalOut = executeSingleCommand(resolvedCmd, true);

    // Save strictly to VFS if redirection used
    if (redirectFile) {
        const dirNode = getDirNode(currentPath);
        if (dirNode) {
            if (appendRedirect && dirNode.contents[redirectFile]) {
                dirNode.contents[redirectFile].content += "\n" + finalOut;
            } else {
                dirNode.contents[redirectFile] = { type: 'file', content: finalOut };
            }
        }
        // Silence output to terminal because it went to file
        outputContainer.lastChild.remove(); 
    }

    return finalOut;
}

function executeSingleCommand(cmdStr, doPrint = true) {
    const args = cmdStr.trim().split(/\s+/);
    const cmd = args[0];
    let output = '';

    if (!cmd) return "";

    switch (cmd) {
        case 'pwd':
            output = currentPath;
            break;
        case 'ls':
            const node = getDirNode(currentPath);
            if (node && node.contents) {
                const files = Object.keys(node.contents).sort();
                let htmlOut = '<div style="display:flex; gap:15px; flex-wrap:wrap;">';
                for(let f of files) {
                    if(node.contents[f].type === 'dir') {
                        htmlOut += `<span style="color:var(--accent-color); font-weight:bold;">${f}</span>`;
                    } else {
                        htmlOut += `<span>${f}</span>`;
                    }
                }
                htmlOut += '</div>';
                if (doPrint) printOutput(htmlOut, true);
                return files.join(' ');
            }
            break;
        case 'cd':
            const target = args[1] || '~';
            const newPath = resolvePath(target);
            const targetNode = getDirNode(newPath);
            if (targetNode && targetNode.type === 'dir') {
                currentPath = newPath;
            } else if (targetNode && targetNode.type !== 'dir') {
                output = `bash: cd: ${target}: Not a directory`;
            } else {
                output = `bash: cd: ${target}: No such file or directory`;
            }
            break;
        case 'clear':
            outputContainer.innerHTML = '';
            break;
        case 'echo':
            // Custom echo handler for basic string evaluation
            output = cmdStr.substring(4).trim().replace(/^["']|["']$/g, '');
            break;
        case 'whoami':
            output = userName;
            break;
        case 'uname':
            output = "Linux DESKTOP-7QI1LOV 5.15.90.1-microsoft-standard-WSL2 #1 SMP Fri Jan 27 02:56:13 UTC 2023 x86_64 x86_64 x86_64 GNU/Linux";
            break;
        case 'cat':
            if (args[1]) {
                const fNode = getFileNode(currentPath, args[1]);
                if (fNode && fNode.type === 'file') {
                    output = fNode.content;
                } else {
                    output = `cat: ${args[1]}: No existe el archivo o el directorio`;
                }
            } else {
                output = "cat: Uso: cat <archivo>";
            }
            break;
        case 'read':
            // Simulate reading input
            let promptText = "";
            if (args[1] === '-p') {
                promptText = args[2] ? args[2].replace(/^["']|["']$/g, '') : "";
                readVarName = args[3] || 'REPLY';
            } else if (args[1] === '-n1' || args[1] === '-n10' || args[1] === '-s') {
                promptText = args[3] ? args[3].replace(/^["']|["']$/g, '') : "";
                readVarName = args[4] || 'REPLY';
            } else {
                readVarName = args[1] || 'REPLY';
            }
            isReadingInput = true;
            if (doPrint && promptText) {
                printOutput(promptText + " ", false, 'output-line prompt-read');
            }
            return "";
        case 'ping':
            output = `PING ${args[1] || 'google.com'} (142.250.200.46) 56(84) bytes of data.\n64 bytes from 142.250.200.46: icmp_seq=1 ttl=116 time=11.2 ms\n64 bytes from 142.250.200.46: icmp_seq=2 ttl=116 time=12.1 ms\n^C\n--- ${args[1] || 'google.com'} ping statistics ---\n2 packets transmitted, 2 received, 0% packet loss`;
            break;
        case 'nmap':
            output = `Starting Nmap 7.92 ( https://nmap.org )\nNmap scan report for ${args[args.length-1] || '10.10.10.10'}\nHost is up (0.041s latency).\nPORT   STATE SERVICE VERSION\n22/tcp open  ssh     OpenSSH 8.2p1 Ubuntu 4ubuntu0.5 (Ubuntu Linux; protocol 2.0)\n80/tcp open  http    Apache httpd 2.4.41 ((Ubuntu))\n|_http-title: Site doesn't have a title (text/html).\nService detection performed. Please report any incorrect results at https://nmap.org/submit/ .`;
            break;
        case 'nc':
            if (args.includes("-lvnp")) {
                output = `listening on [any] ${args[args.length-1]} ...\nconnect to [192.168.1.10] from (UNKNOWN) [10.10.10.10] 53922\nbash-5.0$ `;
            } else {
                output = `Ncat: Version 7.92 ( https://nmap.org/ncat )\nNcat: Connected to ${args[1] || '127.0.0.1'}:${args[2] || '80'}.\nNcat: 0 bytes sent, 0 bytes received in 1.01 seconds.`;
            }
            break;
        case 'sudo':
            if (args.includes("-l")) {
                output = `Matching Defaults entries for soygeekgirl on kali:\n    env_reset, mail_badpass, secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\\:/sbin\\:/bin\\:/snap/bin\n\nUser soygeekgirl may run the following commands on kali:\n    (ALL : ALL) ALL\n    (root) NOPASSWD: /usr/bin/bash`;
            } else if (args.includes("-u") && args.includes("root") && args.includes("-i")) {
               output = `root@DESKTOP-7QI1LOV:~# `; 
            } else {
               output = `[sudo] password for alexa: \nsudo: 3 incorrect password attempts`;
            }
            break;
        case 'grep':
            if (args.length >= 3) {
                const term = args[1].replace(/^["']|["']$/g, '');
                const targetFile = args[args.length - 1];
                const fNode = getFileNode(currentPath, targetFile);
                if (fNode && fNode.type === 'file') {
                   const lines = fNode.content.split('\n');
                   const matches = lines.filter(l => l.includes(term));
                   output = matches.join('\n');
                } else if (args.includes("-Eo") || args.includes("-y")) {
                   output = "grep: Salida emulada para patrones complejos";
                } else {
                   output = `grep: ${targetFile}: No existe el archivo o el directorio`;
                }
            } else {
                output = "grep: Uso: grep [patrón] [archivo]";
            }
            break;
        case 'find':
            output = `./nivel1.txt\n./robots.txt\n./secreto.txt\n./README.md`;
            break;
        case 'diff':
            output = `1c1\n< Texto original de configuración.\n---\n> Texto original de configuración con cambios en puerto 8080.\n`;
            break;
        case 'hash-identifier':
        case 'hashid':
            output = `   #########################################################################
   #     __  __                     __           ______    _____           #
   #    / / / /____ _ _____ / /_   / /_   ____ /_  __/   / ___/          #
   #   / /_/ // __ \`// ___// __ \\ / __ \\ / __ \`// /      \\__ \\           #
   #  / __  // /_/ /(__  )/ / / // /_/ // /_/ // /      ___/ /           #
   # /_/ /_/ \\__,_//____//_/ /_//_.___/ \\__,_//_/      /____/            #
   #                                                                       #
   #########################################################################
   
 Analyzing hash...
 Possible Hashs:
 [+] MD5
 [+] Domain Cached Credentials - MD4(MD4(($pass)).(strtolower($username)))
 
 Done!`;
            break;
        case 'crontab':
            if (args.includes('-l')) {
                output = `# m h  dom mon dow   command\n*/5 * * * * /home/alexa/bashCurso/clima.sh\n@reboot ncat -lvnp 4444 -e /bin/bash`;
            } else {
                output = `crontab: usage error: unrecognized option`;
            }
            break;
        case 'curl':
            if (args.includes('inlanefreight.com')) {
                output = `<!DOCTYPE html><html><body><h1>Inlanefreight Main</h1></body></html>`;
            } else if (args.includes('-X') && args.includes('POST')) {
                output = `{"status":"success","message":"Data submitted to API"}`;
            } else {
                output = `{"data":{"version":"v2","key":"secret_api_token_1337"}}`;
            }
            break;
        case 'wget':
            output = `--2026-10-10 10:10:10--  ${args[args.length - 1] || 'http://example.com'}\nResolving host...\nConnecting...\nHTTP request sent, awaiting response... 200 OK\nLength: unspecified [text/html]\nSaving to: 'STDOUT'\n\n<html response simulated>`;
            break;
        default:
            output = `${cmd}: orden no encontrada`;
    }

    if (doPrint && output !== '') printOutput(output);
    return output;
}

function resolvePath(targetPath) {
    if (targetPath === '~') return '/home/soygeekgirl';
    if (targetPath.startsWith('/')) return targetPath;
    
    const currentParts = currentPath.split('/').filter(Boolean);
    const targetParts = targetPath.split('/').filter(Boolean);
    
    for (const part of targetParts) {
        if (part === '.') continue;
        if (part === '..') {
            currentParts.pop();
        } else {
            currentParts.push(part);
        }
    }
    
    return '/' + currentParts.join('/');
}

function getDirNode(path) {
    const parts = path.split('/').filter(Boolean);
    const root = {
        type: 'dir',
        contents: {
            'home': {
                type: 'dir',
                contents: {
                    'soygeekgirl': fileSystem['/home/soygeekgirl']
                }
            }
        }
    };
    
    let current = root;
    for (const part of parts) {
        if (current.type !== 'dir' || !current.contents[part]) return null;
        current = current.contents[part];
    }
    return current;
}

function getFileNode(currentDirPath, fileName) {
    const dir = getDirNode(currentDirPath);
    if (dir && dir.contents[fileName]) {
        return dir.contents[fileName];
    }
    return null;
}

function checkLevel(cmd, output, path, envVars) {
    if (currentLevelIndex >= levels.length) return;
    
    const level = levels[currentLevelIndex];
    if (level.checkCondition(cmd, output, path, envVars)) {
        printOutput('<div class="success-msg">✓ ¡Objetivo completado! Pasando al siguiente nivel...</div>', true);
        currentLevelIndex++;
        setTimeout(() => {
            loadLevel(currentLevelIndex);
        }, 1800);
    }
}

// Start app
init();
