import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 服务端接口基址：部署到站点时由 scripts/build-md-reader.mjs 注入
// MD_READER_API_BASE（站内部署为 /api/md-reader）；独立本地运行留空，
// 走 server/server.mjs 暴露的根路径 /api。
const apiBase = process.env.MD_READER_API_BASE || '/api';

export default defineConfig({
  base: './',
  define: {
    __MD_READER_API_BASE__: JSON.stringify(apiBase),
  },
  plugins: [
    viteSingleFile({
      useRecommendedBuildConfig: true,
      removeViteModuleLoader: true,
    }),
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3456',
        changeOrigin: true,
      },
    },
  },
});
