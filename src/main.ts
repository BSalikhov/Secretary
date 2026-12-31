import '@fontsource-variable/commissioner/wght.css'
import '@fontsource-variable/reem-kufi/wght.css'
import './styles.css'
import { createApp } from 'vue'
import { startSync } from './lib/sync'
import App from './ui/App.vue'
import { startApp } from './ui/state'

startApp()
startSync()
// Asks the browser not to clear this site's data when space runs low.
void navigator.storage?.persist?.()
createApp(App).mount('#app')
