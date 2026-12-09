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
  <footer class="bg-gray-900 text-gray-300 pt-16 pb-12 border-t border-gray-800">
    <div class="max-w-screen-xl mx-auto px-4 lg:px-6">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
        <div class="space-y-4">
          <div class="flex items-center space-x-3">
            <img src="@/assets/logoMI.png" class="h-8 w-auto" alt="Logo MiTurno" />
            <span class="text-xl font-bold tracking-tight text-white">MiTurno</span>
          </div>
          <p class="text-sm text-gray-400 leading-relaxed">
            Tu salud, nuestra prioridad. Plataforma líder en gestión de turnos médicos y experiencias de salud sin complicaciones.
          </p>
          <div class="flex space-x-4 text-emerald-400">
            <a href="#" class="hover:text-white transition-colors">
              <span class="sr-only">Twitter</span>
              <IconTwitter class="h-5 w-5" />
            </a>
            <a href="#" class="hover:text-white transition-colors">
              <span class="sr-only">LinkedIn</span>
              <IconLinkedin class="h-5 w-5" />
            </a>
            <a href="#" class="hover:text-white transition-colors">
              <span class="sr-only">GitHub</span>
              <IconGithub class="h-5 w-5" />
            </a>
          </div>
        </div>

        <div>
          <h4 class="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Especialidades</h4>
          <ul class="space-y-2.5 text-sm">
            <li v-for="specialty in specialties" :key="specialty">
              <button type="button" class="hover:text-emerald-400 transition-colors" @click="openBooking()">
                {{ specialty }}
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 class="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Enlaces Útiles</h4>
          <ul class="space-y-2.5 text-sm">
            <li><a href="#beneficios" class="hover:text-emerald-400 transition-colors">Sobre Nosotros</a></li>
            <li><a href="#especialidades" class="hover:text-emerald-400 transition-colors">Nuestros Profesionales</a></li>
            <li><a href="#faq" class="hover:text-emerald-400 transition-colors">Preguntas Frecuentes</a></li>
            <li><a href="#" class="hover:text-emerald-400 transition-colors">Política de Privacidad</a></li>
            <li><a href="#" class="hover:text-emerald-400 transition-colors">Términos y Condiciones</a></li>
          </ul>
        </div>

        <div>
          <h4 class="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Contacto y Soporte</h4>
          <ul class="space-y-2.5 text-sm text-gray-400">
            <li class="flex items-center gap-2">
              <IconMapMarkerOutline class="h-4 w-4 shrink-0 text-emerald-400" />
              Pista Juan Pablo II, Managua, Nicaragua
            </li>
            <li class="flex items-center gap-2">
              <IconPhoneOutline class="h-4 w-4 shrink-0 text-emerald-400" />
              +505 2222-8877
            </li>
            <li class="flex items-center gap-2">
              <IconEmailOutline class="h-4 w-4 shrink-0 text-emerald-400" />
              soporte@miturno.com
            </li>
            <li class="flex items-center gap-2">
              <IconClockOutline class="h-4 w-4 shrink-0 text-emerald-400" />
              Lun - Sáb: 8:00 - 20:00
            </li>
          </ul>
        </div>
      </div>

      <div class="pt-8 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-500">
        <p>&copy; 2026 MiTurno. Todos los derechos reservados.</p>
        <p class="mt-4 sm:mt-0">Diseñado con excelencia para la salud digital.</p>
      </div>
    </div>
  </footer>
</template>
