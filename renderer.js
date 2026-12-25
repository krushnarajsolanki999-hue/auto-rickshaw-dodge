(function () {
  "use strict";

  const vertexShader = `#version 300 es
    out vec2 uv;
    void main() {
      vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      uv = vec2(corner.x, 1.0 - corner.y);
      gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
    }`;

  const fragmentShader = `#version 300 es
    precision mediump float;
    uniform sampler2D scene;
    uniform float desaturation;
    in vec2 uv;
    out vec4 pixel;
    void main() {
      vec3 color = texture(scene, uv).rgb;
      float edge = dot(uv - 0.5, uv - 0.5);
      color *= vec3(1.0, 0.993, 1.018) * (1.0 - 0.18 * edge);
      float gray = dot(color, vec3(0.299, 0.587, 0.114));
      pixel = vec4(mix(color, vec3(gray), desaturation), 1.0);
    }`;

  function makeProgram(gl) {
    const program = gl.createProgram();
    if (!program) return null;
    for (const [source, type] of [[vertexShader, gl.VERTEX_SHADER], [fragmentShader, gl.FRAGMENT_SHADER]]) {
      const shader = gl.createShader(type);
      if (!shader) {
        gl.deleteProgram(program);
        return null;
      }
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      const compiled = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
      if (compiled) gl.attachShader(program, shader);
      gl.deleteShader(shader);
      if (!compiled) {
        gl.deleteProgram(program);
        return null;
      }
    }
    gl.linkProgram(program);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
    gl.deleteProgram(program);
    return null;
  }

  window.createRenderer = function (canvas) {
    const source = document.createElement("canvas");
    const context = source.getContext("2d", { alpha: false });
    const forced = new URLSearchParams(location.search).get("renderer") === "2d";
    const gl = forced ? null : canvas.getContext("webgl2", {
      alpha: false, antialias: false, depth: false, stencil: false,
    });
    let webgl, fallback, output;

    function useFallback() {
      // A canvas with a WebGL context cannot acquire a 2D context on loss.
      // Keep the original element and its pointer handlers underneath.
      fallback = gl ? document.createElement("canvas") : canvas;
      if (gl) {
        fallback.width = canvas.width;
        fallback.height = canvas.height;
        fallback.setAttribute("aria-hidden", "true");
        Object.assign(fallback.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
        canvas.after(fallback);
      }
      output = fallback.getContext("2d", { alpha: false });
      canvas.dataset.renderer = "2d";
    }

    function allocateTexture() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, source.width, source.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }

    function initWebgl() {
      const program = makeProgram(gl);
      if (!program) return false;
      const texture = gl.createTexture();
      if (!texture) {
        gl.deleteProgram(program);
        return false;
      }
      gl.useProgram(program);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(program, "scene"), 0);
      webgl = { desaturation: gl.getUniformLocation(program, "desaturation") };
      allocateTexture();
      canvas.dataset.renderer = "webgl2";
      return true;
    }

    if (!gl || !initWebgl()) useFallback();
    if (gl) {
      canvas.addEventListener("webglcontextlost", event => {
        event.preventDefault();
        webgl = null;
        if (!fallback) useFallback();
      });
      canvas.addEventListener("webglcontextrestored", () => {
        if (!initWebgl()) return;
        fallback?.remove();
        fallback = output = null;
      });
    }

    function resize(width, height) {
      const sourceChanged = source.width !== width || source.height !== height;
      const canvasChanged = canvas.width !== width || canvas.height !== height;
      if (sourceChanged) {
        source.width = width;
        source.height = height;
      }
      if (canvasChanged) {
        canvas.width = width;
        canvas.height = height;
        if (fallback && fallback !== canvas) {
          fallback.width = width;
          fallback.height = height;
        }
      }
      if (webgl && (sourceChanged || canvasChanged)) allocateTexture();
    }

    function present(desaturation = 0) {
      if (webgl) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.uniform1f(webgl.desaturation, desaturation);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else {
        output.drawImage(source, 0, 0);
        if (desaturation > 0) {
          output.globalCompositeOperation = "saturation";
          output.globalAlpha = desaturation;
          output.fillStyle = "#808080";
          output.fillRect(0, 0, source.width, source.height);
          output.globalAlpha = 1;
          output.globalCompositeOperation = "source-over";
        }
      }
    }

    return { context, resize, present };
  };
})();
