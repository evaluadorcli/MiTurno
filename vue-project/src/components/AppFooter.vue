<script setup lang="ts">
import { useRouter } from 'vue-router'
import IconTwitter from '~icons/mdi/twitter'
import IconLinkedin from '~icons/mdi/linkedin'
import IconGithub from '~icons/mdi/github'
import IconMapMarkerOutline from '~icons/mdi/map-marker-outline'
import IconPhoneOutline from '~icons/mdi/phone-outline'
import IconEmailOutline from '~icons/mdi/email-outline'
import IconClockOutline from '~icons/mdi/clock-outline'

const router = useRouter()

function openBooking(): void {
  void router.push({ name: 'patient-book-appointment' })
}

const specialties = ['Cardiología', 'Pediatría', 'Dermatología', 'Medicina General', 'Oftalmología']
</script>

<template>
  <footer class="border-t border-[#6A5ACD]/25 pt-14 pb-10 text-neutral-400">
    <div class="mx-auto max-w-screen-xl px-4 lg:px-6">
      <div class="mb-10 grid grid-cols-1 gap-10 md:grid-cols-4">
        <div class="space-y-4">
          <div class="flex items-center space-x-3">
            <img src="@/assets/logo-isotipo.jpg" class="h-8 w-8 rounded-lg object-contain mix-blend-screen" alt="Isotipo MiTurno" />
            <span class="text-lg font-bold tracking-tight text-white">MiTurno</span>
          </div>
          <p class="text-sm leading-relaxed text-neutral-500">
            Tu salud, nuestra prioridad. Plataforma líder en gestión de turnos médicos y experiencias de salud sin complicaciones.
          </p>
          <div class="flex space-x-4 text-[#B8A7FF]">
            <a href="#" class="transition-colors hover:text-white">
              <span class="sr-only">Twitter</span>
              <IconTwitter class="h-5 w-5" />
            </a>
            <a href="#" class="transition-colors hover:text-white">
              <span class="sr-only">LinkedIn</span>
              <IconLinkedin class="h-5 w-5" />
            </a>
            <a href="#" class="transition-colors hover:text-white">
              <span class="sr-only">GitHub</span>
              <IconGithub class="h-5 w-5" />
            </a>
          </div>
        </div>

        <div>
          <h4 class="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Especialidades</h4>
          <ul class="space-y-2.5 text-sm">
            <li v-for="specialty in specialties" :key="specialty">
              <button type="button" class="transition-colors hover:text-[#B8A7FF]" @click="openBooking()">
                {{ specialty }}
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 class="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Enlaces Útiles</h4>
          <ul class="space-y-2.5 text-sm">
            <li><a href="#beneficios" class="transition-colors hover:text-[#B8A7FF]">Sobre Nosotros</a></li>
            <li><a href="#especialidades" class="transition-colors hover:text-[#B8A7FF]">Nuestros Profesionales</a></li>
            <li><a href="#faq" class="transition-colors hover:text-[#B8A7FF]">Preguntas Frecuentes</a></li>
            <li><a href="#" class="transition-colors hover:text-[#B8A7FF]">Política de Privacidad</a></li>
            <li><a href="#" class="transition-colors hover:text-[#B8A7FF]">Términos y Condiciones</a></li>
          </ul>
        </div>

        <div>
          <h4 class="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Contacto y Soporte</h4>
          <ul class="space-y-2.5 text-sm text-neutral-500">
            <li class="flex items-center gap-2">
              <IconMapMarkerOutline class="h-4 w-4 shrink-0 text-[#B8A7FF]" />
              Pista Juan Pablo II, Managua, Nicaragua
            </li>
            <li class="flex items-center gap-2">
              <IconPhoneOutline class="h-4 w-4 shrink-0 text-[#B8A7FF]" />
              +505 2222-8877
            </li>
            <li class="flex items-center gap-2">
              <IconEmailOutline class="h-4 w-4 shrink-0 text-[#B8A7FF]" />
              soporte@miturno.com
            </li>
            <li class="flex items-center gap-2">
              <IconClockOutline class="h-4 w-4 shrink-0 text-[#B8A7FF]" />
              Lun - Sáb: 8:00 - 20:00
            </li>
          </ul>
        </div>
      </div>

      <div class="flex flex-col items-center justify-between border-t border-[#6A5ACD]/20 pt-6 text-xs text-neutral-600 sm:flex-row">
        <p>&copy; 2026 MiTurno. Todos los derechos reservados.</p>
        <p class="mt-4 sm:mt-0">Diseñado con excelencia para la salud digital.</p>
      </div>
    </div>
  </footer>
</template>
