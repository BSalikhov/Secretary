import '@fontsource-variable/commissioner/wght.css'
import '@fontsource-variable/literata/opsz.css'
import '@fontsource/amiri-quran/400.css'
import './styles.css'
import { createApp } from 'vue'
import { startReminders } from './lib/reminders'
import { startSync } from './lib/sync'
import App from './ui/App.vue'
import { now, startApp } from './ui/state'

startApp()
startSync()
startReminders(now)
// Asks the browser not to clear this site's data when space runs low.
void navigator.storage?.persist?.()
createApp(App).mount('#app')
