<script setup lang="ts">
import { useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'

const router = useRouter()

function openBooking(): void {
  void router.push({ name: 'patient-book-appointment' })
}
</script>

<template>
  <div class="min-h-screen bg-white flex flex-col font-sans">
    <AppHeader @open-booking="openBooking" />
    <RouterView />
  </div>
</template>
