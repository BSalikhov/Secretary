<script setup lang="ts">
const PATHS = {
  back: 'M20 12H4.500M11 5l-7 7 7 7',
  previous: 'M14.500 5.500 8 12l6.500 6.500',
  next: 'M9.500 5.500 16 12l-6.500 6.500',
  goals: 'M12 3a9 9 0 1 0 9 9M12 7.500a4.500 4.500 0 1 0 4.500 4.500M12 12l5-5M17 7V4l3-1.500V4l1.500 0L20 7z',
  home: 'M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z',
  today: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1.5v2M12 20.500v2M1.500 12h2M20.500 12h2M4.600 4.600 6 6M18 18l1.400 1.400M4.600 19.400 6 18M18 6l1.400-1.400',
  plan: 'M4 5.500h16v15H4zM4 10h16M8.500 3v4M15.500 3v4',
  review: 'M4 4v5h5M4.600 9A8.500 8.500 0 1 1 3.500 13M12 8v4.500l3 2',
  settings: 'M4 7h9M18 7h2M4 17h2M11 17h9M15.500 4.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M8.500 14.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5',
  edit: 'M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 3L8.500 19zM14 6.500l3 3',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  plus: 'M12 5v14M5 12h14',
}
defineProps<{ name: keyof typeof PATHS }>()
</script>

<template>
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="PATHS[name]" /></svg>
</template>
