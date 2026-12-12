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

function syncInputsFromState() {
    for (const key of FLOAT_KEYS) {
        const input = document.getElementById(key);
        const output = document.querySelector(`output[data-for="${key}"]`);
        if (input) input.value = state[key];
        if (output) output.textContent = Number(state[key]).toFixed(2);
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
            if (output) output.textContent = state[key].toFixed(2);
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
