const { defineConfig } = require('@vue/cli-service')

if (!process.env.VUE_APP_API_KEY?.trim()) {
  throw new Error('Falta VUE_APP_API_KEY en .env.local o en el entorno de compilación.')
}

module.exports = defineConfig({
  transpileDependencies: true,
  devServer: {
    port: 3000 // Cambia este valor al puerto que prefieras
  }
})
