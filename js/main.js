const DEFAULTS = {
    velocidad: 0.3,
    cantidadPetalos: 0.6,
    largoPetalo: 0.75,
    anchoPetalo: 0.65,
    surcos: 0.6,
    colorBase: "#ffe4ec",
    colorPunta: "#ff2e7e",
    colorTallo: "#7fb83b",
    cantidadColor1: 0.7,
    cantidadColor2: 0.7,
    cantidadColor3: 0.5,
    cantidadFilamentos: 0.8,
    largoFilamento: 0.45,
    aperturaFilamento: 0.5,
    colorFilamento: "#fff6c2",
    colorAntera: "#ffb703",
    colorBrillo: "#ffffff",
    colorFondo1: "#1d132b",
    colorFondo2: "#090611",
    orientacion: [0.5, 0.5],
};

const FLOAT_KEYS = [
    "velocidad",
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

// Rangos seguros para el randomizador (garantizan flores equilibradas)
const RANDOM_RANGES = {
    velocidad: [0.1, 0.65, 0.01],
    cantidadPetalos: [0.4, 1.2, 0.1],
    largoPetalo: [0.45, 1.0, 0.01],
    anchoPetalo: [0.3, 0.95, 0.01],
    surcos: [0.25, 0.95, 0.01],
    cantidadColor1: [0.25, 0.95, 0.01],
    cantidadColor2: [0.25, 0.95, 0.01],
    cantidadColor3: [0.1, 0.85, 0.01],
    cantidadFilamentos: [0.4, 1.4, 0.1],
    largoFilamento: [0.15, 0.75, 0.01],
    aperturaFilamento: [0.2, 1.15, 0.01],
};

const COLOR_KEYS = [
    "colorBase",
    "colorPunta",
    "colorTallo",
    "colorFilamento",
    "colorAntera",
    "colorBrillo",
    "colorFondo1",
    "colorFondo2",
];

const state = structuredClone(DEFAULTS);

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

function randomizeFlower() {
    for (const [key, [min, max, step]] of Object.entries(RANDOM_RANGES)) {
        state[key] = randRange(min, max, step);
    }

    // Evita que estambres muy largos sobresalgan demasiado si el petalo es corto
    const maxFil = Math.min(0.85, state.largoPetalo * 0.9);
    state.largoFilamento = Math.min(state.largoFilamento, Number(maxFil.toFixed(2)));

    // Paleta armonica por tono principal de la flor
    const mainHue = Math.random() * 360;
    const baseHue = mainHue + (Math.random() * 44 - 22);
    const bgHue = mainHue + 150 + (Math.random() * 60 - 30);

    state.colorPunta = hslToHex(mainHue, randRange(65, 95, 1), randRange(46, 66, 1));
    state.colorBase = hslToHex(baseHue, randRange(35, 78, 1), randRange(76, 94, 1));
    state.colorTallo = hslToHex(randRange(75, 132, 1), randRange(42, 74, 1), randRange(36, 56, 1));
    state.colorFilamento = hslToHex(baseHue + 15, randRange(25, 65, 1), randRange(80, 95, 1));
    state.colorAntera = hslToHex(randRange(24, 54, 1), randRange(78, 98, 1), randRange(46, 62, 1));
    state.colorBrillo = hslToHex(mainHue, randRange(15, 50, 1), randRange(88, 99, 1));
    state.colorFondo1 = hslToHex(bgHue, randRange(28, 52, 1), randRange(10, 20, 1));
    state.colorFondo2 = hslToHex(bgHue + 12, randRange(30, 55, 1), randRange(4, 9, 1));

    syncInputsFromState();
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

function syncInputsFromState() {
    for (const key of FLOAT_KEYS) {
        const input = document.getElementById(key);
        const output = document.querySelector(`output[data-for="${key}"]`);
        if (input) input.value = state[key];
        if (output) output.textContent = formatOutput(key, state[key]);
    }
    for (const key of COLOR_KEYS) {
        const input = document.getElementById(key);
        if (input) input.value = state[key];
    }
}

function bindUI(canvas) {
    syncInputsFromState();

    for (const key of FLOAT_KEYS) {
        const input = document.getElementById(key);
        const output = document.querySelector(`output[data-for="${key}"]`);
        input.addEventListener("input", () => {
            state[key] = parseFloat(input.value);
            if (output) output.textContent = formatOutput(key, state[key]);
        });
    }

    for (const key of COLOR_KEYS) {
        const input = document.getElementById(key);
        input.addEventListener("input", () => {
            state[key] = input.value;
        });
    }

    const panel = document.getElementById("controls-panel");
    document.getElementById("toggle-panel").addEventListener("click", () => {
        panel.classList.toggle("collapsed");
    });

    document.getElementById("randomize").addEventListener("click", randomizeFlower);

    document.getElementById("reset-view").addEventListener("click", () => {
        state.orientacion = [...DEFAULTS.orientacion];
    });

    document.getElementById("reset-defaults").addEventListener("click", () => {
        Object.assign(state, structuredClone(DEFAULTS));
        syncInputsFromState();
    });

    // Arrastre sobre el canvas para controlar el uniform `orientacion`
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
            `${err.message}\n\nRecordá abrir el proyecto con un servidor local (Live Server, python -m http.server o npx serve), no con doble clic en el HTML.`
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

    // Quad de pantalla completa (2 triángulos)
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

    // Textura vacía para `backbuffer` (evita warnings de sampler2D sin enlazar)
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
        orientacion: gl.getUniformLocation(program, "orientacion"),
    };
    for (const key of FLOAT_KEYS) {
        uniforms[key] = gl.getUniformLocation(program, key);
    }
    for (const key of COLOR_KEYS) {
        uniforms[key] = gl.getUniformLocation(program, key);
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
        gl.uniform2f(uniforms.orientacion, state.orientacion[0], state.orientacion[1]);

        for (const key of FLOAT_KEYS) {
            gl.uniform1f(uniforms[key], state[key]);
        }
        for (const key of COLOR_KEYS) {
            const [r, g, b] = hexToRgb(state[key]);
            gl.uniform3f(uniforms[key], r, g, b);
        }

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
}

init();
