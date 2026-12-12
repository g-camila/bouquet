const DEFAULTS = {
    cantidadFlores: 7,
    velocidad: 0.25,
    orientacion: [0.5, 0.52],
    colorTallo: "#5e9c42",
    colorPapel: "#f4e6d8",
    colorCinta: "#d6456b",
    colorBrillo: "#ffffff",
    colorFondo1: "#1d132b",
    colorFondo2: "#090611",
    tipos: [
        {
            // Flor A: protagonista rosa/coral
            cantidadPetalos: 0.7,
            largoPetalo: 0.85,
            anchoPetalo: 0.7,
            surcos: 0.65,
            colorBase: "#ffe4ec",
            colorPunta: "#ff2e7e",
            cantidadColor1: 0.7,
            cantidadColor2: 0.7,
            cantidadColor3: 0.45,
            cantidadFilamentos: 0.8,
            largoFilamento: 0.45,
            aperturaFilamento: 0.5,
            colorFilamento: "#fff6c2",
            colorAntera: "#ffb703",
        },
        {
            // Flor B: secundaria lavanda/violeta
            cantidadPetalos: 0.6,
            largoPetalo: 0.72,
            anchoPetalo: 0.58,
            surcos: 0.55,
            colorBase: "#f5e8ff",
            colorPunta: "#9b5de5",
            cantidadColor1: 0.65,
            cantidadColor2: 0.75,
            cantidadColor3: 0.4,
            cantidadFilamentos: 0.7,
            largoFilamento: 0.4,
            aperturaFilamento: 0.45,
            colorFilamento: "#fff5d6",
            colorAntera: "#f9a826",
        },
        {
            // Flor C: acento calida durazno/dorado
            cantidadPetalos: 0.8,
            largoPetalo: 0.65,
            anchoPetalo: 0.52,
            surcos: 0.5,
            colorBase: "#fff3d6",
            colorPunta: "#ff7b54",
            cantidadColor1: 0.6,
            cantidadColor2: 0.68,
            cantidadColor3: 0.35,
            cantidadFilamentos: 0.6,
            largoFilamento: 0.38,
            aperturaFilamento: 0.42,
            colorFilamento: "#ffffff",
            colorAntera: "#ffbe0b",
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
    "colorFilamento",
    "colorAntera",
];

const GLOBAL_COLOR_KEYS = [
    "colorTallo",
    "colorPapel",
    "colorCinta",
    "colorBrillo",
    "colorFondo1",
    "colorFondo2",
];

const RANDOM_RANGES = {
    cantidadPetalos: [0.4, 1.2, 0.1],
    largoPetalo: [0.48, 0.96, 0.01],
    anchoPetalo: [0.32, 0.88, 0.01],
    surcos: [0.28, 0.92, 0.01],
    cantidadColor1: [0.3, 0.92, 0.01],
    cantidadColor2: [0.3, 0.92, 0.01],
    cantidadColor3: [0.1, 0.75, 0.01],
    cantidadFilamentos: [0.4, 1.3, 0.1],
    largoFilamento: [0.18, 0.68, 0.01],
    aperturaFilamento: [0.22, 1.0, 0.01],
};

const state = structuredClone(DEFAULTS);
let activeType = 0;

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

function randomizeType(typeIdx, hueOverride = null) {
    const target = state.tipos[typeIdx];
    for (const [key, [min, max, step]] of Object.entries(RANDOM_RANGES)) {
        target[key] = randRange(min, max, step);
    }

    const maxFil = Math.min(0.75, target.largoPetalo * 0.85);
    target.largoFilamento = Math.min(target.largoFilamento, Number(maxFil.toFixed(2)));

    const mainHue = hueOverride !== null ? hueOverride : Math.random() * 360;
    const baseHue = mainHue + (Math.random() * 36 - 18);

    target.colorPunta = hslToHex(mainHue, randRange(65, 94, 1), randRange(48, 66, 1));
    target.colorBase = hslToHex(baseHue, randRange(30, 75, 1), randRange(78, 95, 1));
    target.colorFilamento = hslToHex(baseHue + 15, randRange(25, 60, 1), randRange(82, 96, 1));
    target.colorAntera = hslToHex(randRange(24, 52, 1), randRange(78, 96, 1), randRange(46, 62, 1));
}

function randomizeBouquet() {
    // Armonia de 3 tonos para el ramo (analoga o triada suave)
    const baseHue = Math.random() * 360;
    const scheme = Math.random();
    const hues =
        scheme < 0.5
            ? [baseHue, baseHue + 35, baseHue - 35] // Analogo
            : [baseHue, baseHue + 145, baseHue + 215]; // Triada suave

    for (let i = 0; i < 3; i++) {
        randomizeType(i, hues[i]);
    }

    state.colorTallo = hslToHex(randRange(88, 132, 1), randRange(36, 62, 1), randRange(32, 48, 1));
    state.colorPapel = hslToHex(baseHue + 20, randRange(18, 40, 1), randRange(78, 92, 1));
    state.colorCinta = hslToHex(baseHue, randRange(58, 86, 1), randRange(42, 60, 1));
    state.colorBrillo = hslToHex(baseHue, randRange(15, 45, 1), randRange(90, 99, 1));

    const bgHue = baseHue + 180 + (Math.random() * 50 - 25);
    state.colorFondo1 = hslToHex(bgHue, randRange(25, 48, 1), randRange(10, 19, 1));
    state.colorFondo2 = hslToHex(bgHue + 12, randRange(28, 52, 1), randRange(4, 9, 1));

    syncInputsFromState();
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
    const velInput = document.getElementById("velocidad");
    const velOutput = document.querySelector('output[data-for="velocidad"]');
    if (velInput) velInput.value = state.velocidad;
    if (velOutput) velOutput.textContent = Number(state.velocidad).toFixed(2);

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

function bindUI(canvas) {
    syncInputsFromState();

    const velInput = document.getElementById("velocidad");
    const velOutput = document.querySelector('output[data-for="velocidad"]');
    velInput.addEventListener("input", () => {
        state.velocidad = parseFloat(velInput.value);
        velOutput.textContent = state.velocidad.toFixed(2);
    });

    for (const key of GLOBAL_COLOR_KEYS) {
        const input = document.getElementById(key);
        input.addEventListener("input", () => {
            state[key] = input.value;
        });
    }

    document.querySelectorAll(".count-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            state.cantidadFlores = Number(btn.dataset.count);
            syncInputsFromState();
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
        });
    }

    for (const key of TYPE_COLOR_KEYS) {
        const input = document.getElementById(key);
        input.addEventListener("input", () => {
            state.tipos[activeType][key] = input.value;
        });
    }

    const panel = document.getElementById("controls-panel");
    document.getElementById("toggle-panel").addEventListener("click", () => {
        panel.classList.toggle("collapsed");
    });

    document.getElementById("randomize-bouquet").addEventListener("click", randomizeBouquet);
    document.getElementById("randomize-type").addEventListener("click", () => {
        randomizeType(activeType);
        syncInputsFromState();
    });

    document.getElementById("reset-view").addEventListener("click", () => {
        state.orientacion = [...DEFAULTS.orientacion];
    });

    document.getElementById("reset-defaults").addEventListener("click", () => {
        Object.assign(state, structuredClone(DEFAULTS));
        syncInputsFromState();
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
    });

    const stopDrag = () => {
        dragging = false;
    };
    canvas.addEventListener("pointerup", stopDrag);
    canvas.addEventListener("pointercancel", stopDrag);
}

async function init() {
    const canvas = document.getElementById("glcanvas");
    const gl = canvas.getContext("webgl");
    if (!gl) {
        showError("Tu navegador no soporta WebGL.");
        return;
    }

    bindUI(canvas);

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
        backbuffer: gl.getUniformLocation(program, "backbuffer"),
        velocidad: gl.getUniformLocation(program, "velocidad"),
        orientacion: gl.getUniformLocation(program, "orientacion"),
        cantidadFlores: gl.getUniformLocation(program, "cantidadFlores"),
        tipos: [0, 1, 2].map((i) => ({
            shape: gl.getUniformLocation(program, `uTipo${i}Shape`),
            colorMix: gl.getUniformLocation(program, `uTipo${i}ColorMix`),
            stamen: gl.getUniformLocation(program, `uTipo${i}Stamen`),
            base: gl.getUniformLocation(program, `uTipo${i}Base`),
            punta: gl.getUniformLocation(program, `uTipo${i}Punta`),
            filamento: gl.getUniformLocation(program, `uTipo${i}Filamento`),
            antera: gl.getUniformLocation(program, `uTipo${i}Antera`),
        })),
    };
    for (const key of GLOBAL_COLOR_KEYS) {
        uniforms[key] = gl.getUniformLocation(program, key);
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
        const width = Math.floor(window.innerWidth * dpr);
        const height = Math.floor(window.innerHeight * dpr);
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
            gl.viewport(0, 0, width, height);
        }
    }

    window.addEventListener("resize", resize);
    resize();

    const start = performance.now();

    function render(now) {
        resize();
        const elapsed = (now - start) * 0.001;

        gl.uniform1f(uniforms.time, elapsed);
        gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
        gl.uniform1i(uniforms.backbuffer, 0);
        gl.uniform1f(uniforms.velocidad, state.velocidad);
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
            const [fr, fg, fb] = hexToRgb(t.colorFilamento);
            const [ar, ag, ab] = hexToRgb(t.colorAntera);

            gl.uniform3f(u.base, br, bg, bb);
            gl.uniform3f(u.punta, pr, pg, pb);
            gl.uniform3f(u.filamento, fr, fg, fb);
            gl.uniform3f(u.antera, ar, ag, ab);
        }

        for (const key of GLOBAL_COLOR_KEYS) {
            const [r, g, b] = hexToRgb(state[key]);
            gl.uniform3f(uniforms[key], r, g, b);
        }

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
}

init();
