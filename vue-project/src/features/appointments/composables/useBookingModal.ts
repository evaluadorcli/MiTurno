import { ref } from 'vue'

const isOpen = ref(false)
const initialSpecialty = ref('')

export function useBookingModal() {
  function open(specialty = ''): void {
    initialSpecialty.value = specialty
    isOpen.value = true
  }

  function close(): void {
    isOpen.value = false
  }

  return { isOpen, initialSpecialty, open, close }
}
