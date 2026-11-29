<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
import BookingModal from '@/components/BookingModal.vue'
import { useBookingModal } from '@/features/appointments/composables/useBookingModal'

const { isOpen, initialSpecialty, open, close } = useBookingModal()
</script>

<template>
  <div class="min-h-screen bg-white flex flex-col font-sans">
    <AppHeader @open-booking="open()" />
    <RouterView />
    <BookingModal :isOpen="isOpen" :initialSpecialty="initialSpecialty" @close="close" />
  </div>
</template>
