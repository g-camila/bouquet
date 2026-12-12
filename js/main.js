const DEFAULTS = {
    cantidadFlores: 7,
    orientacion: [0.5, 0.52],
    colorTallo: "#98cc8e",
    colorBrillo: "#fff9f5",
    colorFondo1: "#221830",
    colorFondo2: "#0d0914",
    dedicatoria: "",
    pixelStyle: 0,
    tipos: [
        {
            // Flor A: rosa suave armonioso
            cantidadPetalos: 0.7,
            largoPetalo: 0.84,
            anchoPetalo: 0.7,
            surcos: 0.65,
            colorBase: "#fff0f5",
            colorPunta: "#f472a8",
            colorCentro: "#b8dba8",
            cantidadColor1: 0.7,
            cantidadColor2: 0.72,
            cantidadColor3: 0.42,
            cantidadFilamentos: 0.8,
            largoFilamento: 0.42,
            aperturaFilamento: 0.44,
            colorFilamento: "#fff8e7",
            colorAntera: "#f6bd60",
        },
        {
            // Flor B: violeta lavanda suave
            cantidadPetalos: 0.6,
            largoPetalo: 0.74,
            anchoPetalo: 0.6,
            surcos: 0.55,
            colorBase: "#f5efff",
            colorPunta: "#a584e8",
            colorCentro: "#c4dfb0",
            cantidadColor1: 0.66,
            cantidadColor2: 0.75,
            cantidadColor3: 0.38,
            cantidadFilamentos: 0.7,
            largoFilamento: 0.38,
            aperturaFilamento: 0.4,
            colorFilamento: "#fcf6ff",
            colorAntera: "#f6bd60",
        },
        {
            // Flor C: amarillo manteca calido
            cantidadPetalos: 0.8,
            largoPetalo: 0.66,
            anchoPetalo: 0.54,
            surcos: 0.5,
            colorBase: "#fffbeb",
            colorPunta: "#f7cb56",
            colorCentro: "#b8dba8",
            cantidadColor1: 0.62,
            cantidadColor2: 0.7,
            cantidadColor3: 0.35,
            cantidadFilamentos: 0.6,
            largoFilamento: 0.36,
            aperturaFilamento: 0.36,
            colorFilamento: "#fffdf5",
            colorAntera: "#e08e45",
        },
    ],
};

// Cuantas instancias de cada tipo (A, B, C) existen segun cantidadFlores
const INSTANCE_COUNTS = {
    3: [1, 1, 1],
    5: [1, 2, 2],
    7: [2, 3, 2],
};

const TYPE_FLOAT_KEYS = [
    "cantidadPetalos",
    "largoPetalo",
    "anchoPetalo",
    "surcos",
    "cantidadColor1",
    "cantidadColor2",
    "cantidadColor3",
    "cantidadFilamentos",
    "largoFilamento",
    "aperturaFilamento",
];

const TYPE_COLOR_KEYS = [
    "colorBase",
    "colorPunta",
    "colorCentro",
    "colorFilamento",
    "colorAntera",
];

const GLOBAL_COLOR_KEYS = [
    "colorTallo",
    "colorBrillo",
    "colorFondo1",
    "colorFondo2",
];

const FLOAT_BOUNDS = {
    cantidadPetalos: [0.3, 1.2],
    largoPetalo: [0.5, 0.9],
    anchoPetalo: [0.2, 1.0],
    surcos: [0.2, 1.0],
    cantidadColor1: [0.15, 1.0],
    cantidadColor2: [0.15, 1.0],
    cantidadColor3: [0.0, 1.0],
    cantidadFilamentos: [0.3, 1.0],
    largoFilamento: [0.0, 1.0],
    aperturaFilamento: [0.12, 0.5],
};

const RANDOM_RANGES = {
    cantidadPetalos: [0.5, 1.1, 0.1],
    largoPetalo: [0.5, 0.9, 0.01],
    anchoPetalo: [0.38, 0.85, 0.01],
    surcos: [0.35, 0.9, 0.01],
    cantidadColor1: [0.45, 0.88, 0.01],
    cantidadColor2: [0.45, 0.88, 0.01],
    cantidadColor3: [0.18, 0.58, 0.01],
    cantidadFilamentos: [0.4, 1.0, 0.1],
    largoFilamento: [0.2, 0.6, 0.01],
    aperturaFilamento: [0.18, 0.5, 0.01],
};

const state = structuredClone(DEFAULTS);
let activeType = 0;
let scheduleRender = () => {};

function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
}

function isHexColor(val) {
    return typeof val === "string" && /^#[0-9a-fA-F]{6}$/.test(val);
}

function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    const num = parseInt(clean, 16);
    return [
        ((num >> 16) & 255) / 255,
        ((num >> 8) & 255) / 255,
        (num & 255) / 255,
    ];
}

function randRange(min, max, step = 0.01) {
    const steps = Math.floor((max - min) / step + 1e-6);
    const pick = Math.floor(Math.random() * (steps + 1));
    return Number((min + pick * step).toFixed(2));
}

function hslToHex(h, s, l) {
    const hue = ((h % 360) + 360) % 360;
    const sat = s / 100;
    const lig = l / 100;
    const a = sat * Math.min(lig, 1 - lig);
    const f = (n) => {
        const k = (n + hue / 30) % 12;
        const color = lig - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color)
            .toString(16)
            .padStart(2, "0");
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

function randomizeType(typeIdx, hueOverride = null, sharedCenterHex = null) {
    const target = state.tipos[typeIdx];
    for (const [key, [min, max, step]] of Object.entries(RANDOM_RANGES)) {
        target[key] = randRange(min, max, step);
    }

    const maxFil = Math.min(0.65, target.largoPetalo * 0.78);
    target.largoFilamento = Math.min(target.largoFilamento, Number(maxFil.toFixed(2)));

    const mainHue = hueOverride !== null ? hueOverride : Math.random() * 360;
    const baseHue = mainHue + (Math.random() * 20 - 10);
    const filamentHue = Math.random() < 0.5 ? baseHue + 12 : mainHue + 180;
    const antherHue =
        Math.random() < 0.5
            ? mainHue + randRange(125, 210, 1) // Contraste armonico
            : randRange(28, 52, 1);            // Dorado / ambar

    target.colorPunta = hslToHex(mainHue, randRange(68, 86, 1), randRange(60, 74, 1));
    target.colorBase = hslToHex(baseHue, randRange(45, 78, 1), randRange(88, 96, 1));
    target.colorCentro =
        sharedCenterHex || hslToHex(randRange(95, 125, 1), randRange(34, 52, 1), randRange(70, 82, 1));
    target.colorFilamento = hslToHex(filamentHue, randRange(32, 72, 1), randRange(68, 94, 1));
    target.colorAntera = hslToHex(antherHue, randRange(70, 94, 1), randRange(48, 68, 1));
}

function randomizeBouquet() {
    // Paletas curadas armoniosas (con variaciones sutiles de saturacion y luz)
    const palettes = [
        [336, 262, 44],  // Rosa, violeta, amarillo
        [345, 285, 35],  // Rosado, lavanda, durazno dorado
        [325, 250, 195], // Rosa, lila, celeste pastel
        [12, 340, 48],   // Coral suave, rosa, amarillo crema
    ];
    const picked = palettes[Math.floor(Math.random() * palettes.length)];
    const jitter = () => randRange(-10, 10, 1);

    const pastelGreen = hslToHex(randRange(98, 126, 1), randRange(30, 46, 1), randRange(64, 74, 1));
    const centerTint = hslToHex(randRange(95, 125, 1), randRange(32, 48, 1), randRange(72, 82, 1));

    for (let i = 0; i < 3; i++) {
        randomizeType(i, picked[i] + jitter(), centerTint);
    }

    state.colorTallo = pastelGreen;
    state.colorBrillo = hslToHex(picked[0], randRange(15, 35, 1), randRange(94, 99, 1));

    const bgHue = (picked[1] + 10) % 360;
    state.colorFondo1 = hslToHex(bgHue, randRange(24, 38, 1), randRange(12, 18, 1));
    state.colorFondo2 = hslToHex(bgHue + 12, randRange(26, 42, 1), randRange(5, 9, 1));

    syncInputsFromState();
}

function encodeSharePayload() {
    const compact = {
        v: 1,
        c: state.cantidadFlores,
        o: state.orientacion.map((n) => Number(n.toFixed(3))),
        t: state.colorTallo,
        b: state.colorBrillo,
        f1: state.colorFondo1,
        f2: state.colorFondo2,
        m: state.dedicatoria.trim().slice(0, 120),
        p: Number(state.pixelStyle.toFixed(2)),
        s: state.tipos.map((tipo) => ({
            f: TYPE_FLOAT_KEYS.map((k) => Number(tipo[k].toFixed(2))),
            c: TYPE_COLOR_KEYS.map((k) => tipo[k]),
        })),
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function applySharePayloadFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("ramo");
    if (!token) return false;

    try {
        let b64 = token.replace(/-/g, "+").replace(/_/g, "/");
        while (b64.length % 4) b64 += "=";
        const binary = atob(b64);
        const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
        const parsed = JSON.parse(new TextDecoder().decode(bytes));

        if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.s) || parsed.s.length !== 3) {
            return false;
        }

        if ([3, 5, 7].includes(parsed.c)) state.cantidadFlores = parsed.c;
        if (Array.isArray(parsed.o) && parsed.o.length === 2) {
            state.orientacion = [
                clamp(Number(parsed.o[0]) || 0.5, 0, 1),
                clamp(Number(parsed.o[1]) || 0.52, 0, 1),
            ];
        }
        if (isHexColor(parsed.t)) state.colorTallo = parsed.t;
        if (isHexColor(parsed.b)) state.colorBrillo = parsed.b;
        if (isHexColor(parsed.f1)) state.colorFondo1 = parsed.f1;
        if (isHexColor(parsed.f2)) state.colorFondo2 = parsed.f2;
        if (typeof parsed.m === "string") state.dedicatoria = parsed.m.slice(0, 120);
        if (typeof parsed.p === "number" && Number.isFinite(parsed.p)) {
            state.pixelStyle = clamp(parsed.p, 0, 1);
        }

        for (let i = 0; i < 3; i++) {
            const src = parsed.s[i];
            if (!src || !Array.isArray(src.f) || !Array.isArray(src.c)) continue;
            TYPE_FLOAT_KEYS.forEach((key, idx) => {
                const raw = Number(src.f[idx]);
                if (!Number.isNaN(raw)) {
                    const [min, max] = FLOAT_BOUNDS[key];
                    state.tipos[i][key] = clamp(raw, min, max);
                }
            });
            TYPE_COLOR_KEYS.forEach((key, idx) => {
                if (isHexColor(src.c[idx])) {
                    state.tipos[i][key] = src.c[idx];
                }
            });
        }
        return true;
    } catch {
        return false;
    }
}

function showError(message) {
    const banner = document.getElementById("error-banner");
    const text = document.getElementById("error-text");
    text.textContent = message;
    banner.classList.remove("hidden");
}

function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error(log || "No se pudo compilar el shader.");
    }
    return shader;
}

function createProgram(gl, vertSrc, fragSrc) {
    const vert = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
    const program = gl.createProgram();
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(program);
        gl.deleteProgram(program);
        throw new Error(log || "No se pudo enlazar el programa WebGL.");
    }
    return program;
}

function formatOutput(key, value) {
    if (key === "cantidadPetalos" || key === "cantidadFilamentos") {
        return String(Math.round(value * 10));
    }
    return Number(value).toFixed(2);
}

function updateInstanceBadges() {
    const counts = INSTANCE_COUNTS[state.cantidadFlores] || INSTANCE_COUNTS[7];
    for (let i = 0; i < 3; i++) {
        const badge = document.querySelector(`[data-badge="${i}"]`);
        if (badge) badge.textContent = `×${counts[i]}`;
    }
}

function syncInputsFromState() {
    const dedInput = document.getElementById("dedicatoria");
    if (dedInput) dedInput.value = state.dedicatoria;

    const pixelStyleInput = document.getElementById("pixelStyle");
    const pixelStyleOutput = document.querySelector('output[data-for="pixelStyle"]');
    if (pixelStyleInput) pixelStyleInput.value = state.pixelStyle;
    if (pixelStyleOutput) pixelStyleOutput.textContent = `${Math.round(state.pixelStyle * 100)}%`;

    for (const key of GLOBAL_COLOR_KEYS) {
        const input = document.getElementById(key);
        if (input) input.value = state[key];
    }

    document.querySelectorAll(".count-btn").forEach((btn) => {
        btn.classList.toggle("active", Number(btn.dataset.count) === state.cantidadFlores);
    });

    updateInstanceBadges();

    const current = state.tipos[activeType];
    for (const key of TYPE_FLOAT_KEYS) {
        const input = document.getElementById(key);
        const output = document.querySelector(`output[data-for="${key}"]`);
        if (input) input.value = current[key];
        if (output) output.textContent = formatOutput(key, current[key]);
    }
    for (const key of TYPE_COLOR_KEYS) {
        const input = document.getElementById(key);
        if (input) input.value = current[key];
    }
}

function bindUI(canvas, isSharedMode) {
    syncInputsFromState();

    const panel = document.getElementById("controls-panel");
    const sharedCard = document.getElementById("shared-card");
    const sharedMessage = document.getElementById("shared-message");

    if (isSharedMode) {
        panel.classList.add("collapsed");
        sharedMessage.textContent = state.dedicatoria;
        sharedCard.classList.remove("hidden");
    }

    document.getElementById("open-editor-btn").addEventListener("click", () => {
        sharedCard.classList.add("hidden");
        panel.classList.remove("collapsed");
    });

    document.getElementById("dedicatoria").addEventListener("input", (e) => {
        state.dedicatoria = e.target.value;
    });

    document.getElementById("share-btn").addEventListener("click", async () => {
        const token = encodeSharePayload();
        const url = new URL(window.location.href);
        url.search = `?ramo=${token}`;
        const shareUrl = url.toString();
        window.history.replaceState(null, "", shareUrl);

        const status = document.getElementById("share-status");
        try {
            await navigator.clipboard.writeText(shareUrl);
            status.textContent = "¡Link copiado! Ya podés mandarlo.";
        } catch {
            window.prompt("Copiá este link para compartir tu ramo:", shareUrl);
            status.textContent = "Link generado en la barra de direcciones.";
        }
        setTimeout(() => {
            status.textContent = "";
        }, 4000);
    });

    for (const key of GLOBAL_COLOR_KEYS) {
        const input = document.getElementById(key);
        input.addEventListener("input", () => {
            state[key] = input.value;
            scheduleRender();
        });
    }

    const pixelStyleInput = document.getElementById("pixelStyle");
    const pixelStyleOutput = document.querySelector('output[data-for="pixelStyle"]');
    pixelStyleInput.addEventListener("input", () => {
        state.pixelStyle = clamp(parseFloat(pixelStyleInput.value), 0, 1);
        if (pixelStyleOutput) pixelStyleOutput.textContent = `${Math.round(state.pixelStyle * 100)}%`;
        scheduleRender();
    });

    document.querySelectorAll(".count-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            state.cantidadFlores = Number(btn.dataset.count);
            syncInputsFromState();
            scheduleRender();
        });
    });

    document.querySelectorAll(".type-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
            activeType = Number(tab.dataset.type);
            document.querySelectorAll(".type-tab").forEach((t) => {
                t.classList.toggle("active", Number(t.dataset.type) === activeType);
            });
            syncInputsFromState();
        });
    });

    for (const key of TYPE_FLOAT_KEYS) {
        const input = document.getElementById(key);
        const output = document.querySelector(`output[data-for="${key}"]`);
        input.addEventListener("input", () => {
            const val = parseFloat(input.value);
            state.tipos[activeType][key] = val;
            if (output) output.textContent = formatOutput(key, val);
            scheduleRender();
        });
    }

    for (const key of TYPE_COLOR_KEYS) {
        const input = document.getElementById(key);
        input.addEventListener("input", () => {
            state.tipos[activeType][key] = input.value;
            scheduleRender();
        });
    }

    document.getElementById("toggle-panel").addEventListener("click", () => {
        panel.classList.toggle("collapsed");
        if (!panel.classList.contains("collapsed")) {
            sharedCard.classList.add("hidden");
        }
    });

    document.getElementById("randomize-bouquet").addEventListener("click", () => {
        randomizeBouquet();
        scheduleRender();
    });
    document.getElementById("randomize-type").addEventListener("click", () => {
        randomizeType(activeType);
        syncInputsFromState();
        scheduleRender();
    });

    document.getElementById("reset-view").addEventListener("click", () => {
        state.orientacion = [...DEFAULTS.orientacion];
        scheduleRender();
    });

    document.getElementById("reset-defaults").addEventListener("click", () => {
        Object.assign(state, structuredClone(DEFAULTS));
        window.history.replaceState(null, "", window.location.pathname);
        syncInputsFromState();
        scheduleRender();
    });

    // Arrastre sobre el canvas para rotar el ramo
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    canvas.addEventListener("pointerdown", (e) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = (e.clientX - lastX) / canvas.clientWidth;
        const dy = (e.clientY - lastY) / canvas.clientHeight;
        lastX = e.clientX;
        lastY = e.clientY;
        state.orientacion[0] = Math.min(1, Math.max(0, state.orientacion[0] + dx));
        state.orientacion[1] = Math.min(1, Math.max(0, state.orientacion[1] - dy));
        scheduleRender();
    });

    const stopDrag = () => {
        dragging = false;
    };
    canvas.addEventListener("pointerup", stopDrag);
    canvas.addEventListener("pointercancel", stopDrag);
}

async function init() {
    const canvas = document.getElementById("glcanvas");
    const gl = canvas.getContext("webgl", {
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
    });
    if (!gl) {
        showError("Tu navegador no soporta WebGL.");
        return;
    }

    const isSharedMode = applySharePayloadFromUrl();
    bindUI(canvas, isSharedMode);

    let vertSrc, fragSrc;
    try {
        [vertSrc, fragSrc] = await Promise.all([
            fetch("shaders/vertex.glsl").then((r) => {
                if (!r.ok) throw new Error("No se pudo cargar shaders/vertex.glsl");
                return r.text();
            }),
            fetch("shaders/fragment.glsl").then((r) => {
                if (!r.ok) throw new Error("No se pudo cargar shaders/fragment.glsl");
                return r.text();
            }),
        ]);
    } catch (err) {
        showError(
            `${err.message}\n\nRecordá abrir el proyecto con un servidor local (Live Server, python -m http.server o npx serve).`
        );
        return;
    }

    let program;
    try {
        program = createProgram(gl, vertSrc, fragSrc);
    } catch (err) {
        showError(err.message);
        return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const dummyTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, dummyTex);
    gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([0, 0, 0, 255])
    );

    const uniforms = {
        time: gl.getUniformLocation(program, "time"),
        resolution: gl.getUniformLocation(program, "resolution"),
        pixelStyle: gl.getUniformLocation(program, "pixelStyle"),
        backbuffer: gl.getUniformLocation(program, "backbuffer"),
        orientacion: gl.getUniformLocation(program, "orientacion"),
        cantidadFlores: gl.getUniformLocation(program, "cantidadFlores"),
        tipos: [0, 1, 2].map((i) => ({
            shape: gl.getUniformLocation(program, `uTipo${i}Shape`),
            colorMix: gl.getUniformLocation(program, `uTipo${i}ColorMix`),
            stamen: gl.getUniformLocation(program, `uTipo${i}Stamen`),
            base: gl.getUniformLocation(program, `uTipo${i}Base`),
            punta: gl.getUniformLocation(program, `uTipo${i}Punta`),
            centro: gl.getUniformLocation(program, `uTipo${i}Centro`),
            filamento: gl.getUniformLocation(program, `uTipo${i}Filamento`),
            antera: gl.getUniformLocation(program, `uTipo${i}Antera`),
        })),
    };
    for (const key of GLOBAL_COLOR_KEYS) {
        uniforms[key] = gl.getUniformLocation(program, key);
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.15);
        const renderScale = 1.0 - 0.65 * state.pixelStyle;
        const width = Math.max(1, Math.floor(window.innerWidth * dpr * renderScale));
        const height = Math.max(1, Math.floor(window.innerHeight * dpr * renderScale));
        canvas.style.imageRendering = state.pixelStyle > 0 ? "pixelated" : "auto";
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
            gl.viewport(0, 0, width, height);
        }
    }

    const start = performance.now();
    let rafPending = false;

    function render(now) {
        rafPending = false;
        resize();
        const elapsed = (now - start) * 0.001;

        gl.uniform1f(uniforms.time, elapsed);
        gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
        gl.uniform1f(uniforms.pixelStyle, state.pixelStyle);
        gl.uniform1i(uniforms.backbuffer, 0);
        gl.uniform2f(uniforms.orientacion, state.orientacion[0], state.orientacion[1]);
        gl.uniform1f(uniforms.cantidadFlores, state.cantidadFlores);

        for (let i = 0; i < 3; i++) {
            const t = state.tipos[i];
            const u = uniforms.tipos[i];
            gl.uniform4f(u.shape, t.cantidadPetalos, t.largoPetalo, t.anchoPetalo, t.surcos);
            gl.uniform4f(u.colorMix, t.cantidadColor1, t.cantidadColor2, t.cantidadColor3, t.largoFilamento);
            gl.uniform4f(u.stamen, t.cantidadFilamentos, t.aperturaFilamento, 0.0, 0.0);

            const [br, bg, bb] = hexToRgb(t.colorBase);
            const [pr, pg, pb] = hexToRgb(t.colorPunta);
            const [cr, cg, cb] = hexToRgb(t.colorCentro);
            const [fr, fg, fb] = hexToRgb(t.colorFilamento);
            const [ar, ag, ab] = hexToRgb(t.colorAntera);

            gl.uniform3f(u.base, br, bg, bb);
            gl.uniform3f(u.punta, pr, pg, pb);
            gl.uniform3f(u.centro, cr, cg, cb);
            gl.uniform3f(u.filamento, fr, fg, fb);
            gl.uniform3f(u.antera, ar, ag, ab);
        }

        for (const key of GLOBAL_COLOR_KEYS) {
            const [r, g, b] = hexToRgb(state[key]);
            gl.uniform3f(uniforms[key], r, g, b);
        }

        gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    scheduleRender = () => {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(render);
    };

    window.addEventListener("resize", () => {
        resize();
        scheduleRender();
    });
    resize();
    scheduleRender();
}

init();
