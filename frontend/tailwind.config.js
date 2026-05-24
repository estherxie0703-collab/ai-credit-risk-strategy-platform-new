export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#07111f",
        panel: "#0b1728",
        panel2: "#101f33",
        line: "#1d3554",
        primary: "#1dd8a7",
        cyan: "#38bdf8",
        amber: "#f59e0b",
        danger: "#ef4444"
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(56, 189, 248, 0.18), 0 18px 60px rgba(0,0,0,0.28)"
      }
    }
  },
  plugins: []
};
