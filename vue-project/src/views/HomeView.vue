<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AppFooter from '@/components/AppFooter.vue'
import IconAccount from '~icons/mdi/account'
import IconHospitalBuilding from '~icons/mdi/hospital-building'
import IconShieldAccount from '~icons/mdi/shield-account'
import IconHeartPulse from '~icons/mdi/heart-pulse'
import IconBabyFaceOutline from '~icons/mdi/baby-face-outline'
import IconShimmer from '~icons/mdi/shimmer'
import IconStethoscope from '~icons/mdi/stethoscope'
import IconToothOutline from '~icons/mdi/tooth-outline'
import IconEyeOutline from '~icons/mdi/eye-outline'
import IconArrowRight from '~icons/mdi/arrow-right'
import IconPlus from '~icons/mdi/plus'
import IconMinus from '~icons/mdi/minus'
import IconCalendarClock from '~icons/mdi/calendar-clock'
import IconBellRingOutline from '~icons/mdi/bell-ring-outline'
import IconClockCheckOutline from '~icons/mdi/clock-check-outline'
import IconShieldLockOutline from '~icons/mdi/shield-lock-outline'
import IconAccountGroupOutline from '~icons/mdi/account-group-outline'
import IconCalendarBlankOutline from '~icons/mdi/calendar-blank-outline'

const router = useRouter()

function goToBooking(): void {
  void router.push({ name: 'patient-book-appointment' })
}

function scrollTo(sectionId: string): void {
  document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
}

function goTo(path: string): void {
  void router.push(path)
}

const portals = [
  {
    title: 'Portal del paciente',
    desc: 'Consulta y gestiona tus citas, historial y perfil personal.',
    icon: IconAccount,
    to: '/portal/paciente'
  },
  {
    title: 'Portal de la clínica',
    desc: 'Administra agenda, pacientes, personal médico y reportes.',
    icon: IconHospitalBuilding,
    to: '/portal/clinica'
  },
  {
    title: 'Administración general',
    desc: 'Accede a los módulos de supervisión y configuración del sistema.',
    icon: IconShieldAccount,
    to: '/portal/admin'
  }
]

const specialties = [
  { id: 1, name: 'Cardiología', icon: IconHeartPulse, desc: 'Cuidado integral de tu corazón y sistema circulatorio con especialistas de confianza.' },
  { id: 2, name: 'Pediatría', icon: IconBabyFaceOutline, desc: 'Atención cálida y profesional para el crecimiento y salud de tus hijos.' },
  { id: 3, name: 'Dermatología', icon: IconShimmer, desc: 'Salud de la piel, diagnóstico temprano y tratamientos dermatológicos avanzados.' },
  { id: 4, name: 'Medicina General', icon: IconStethoscope, desc: 'Consulta primaria, chequeos preventivos y derivación experta.' },
  { id: 5, name: 'Odontología', icon: IconToothOutline, desc: 'Estética dental, ortodoncia y salud bucal sin dolor ni esperas.' },
  { id: 6, name: 'Oftalmología', icon: IconEyeOutline, desc: 'Exámenes visuales completos, cirugía láser y corrección óptica.' }
]

const benefits = [
  { icon: IconCalendarClock, title: 'Agenda 24/7 en tiempo real', desc: 'Reserva turnos a cualquier hora del día desde cualquier dispositivo.' },
  { icon: IconBellRingOutline, title: 'Recordatorios automáticos', desc: 'Notificaciones inteligentes para que nunca olvides una cita importante.' },
  { icon: IconClockCheckOutline, title: 'Historial y seguimiento', desc: 'Accede a tus citas pasadas y futuras de forma organizada y segura.' },
  { icon: IconShieldLockOutline, title: 'Datos protegidos', desc: 'Tu información médica se gestiona con autorización y privacidad.' }
]

const steps = [
  { num: '01', title: 'Busca tu especialista', desc: 'Filtra por especialidad médica, ubicación o profesional de confianza.' },
  { num: '02', title: 'Elige día y hora', desc: 'Visualiza la agenda en tiempo real y selecciona el turno que mejor se adapte a ti.' },
  { num: '03', title: 'Confirma y asiste', desc: 'Recibe recordatorios automáticos por correo y acude a tu consulta sin filas.' }
]

const faqs = [
  { q: '¿Es gratuito utilizar MiTurno?', a: 'Sí, para los pacientes el servicio de búsqueda y reserva de turnos médicos es 100% gratuito.' },
  { q: '¿Cómo recibo la confirmación de mi turno?', a: 'Recibirás un correo electrónico con todos los detalles de tu cita, incluyendo dirección, hora y recomendaciones previas.' },
  { q: '¿Puedo cancelar o reprogramar una cita?', a: 'Por supuesto. Desde tu panel o correo de confirmación puedes gestionar tus turnos de forma autónoma con al menos 24 horas de anticipación.' },
  { q: '¿Trabajan con seguros médicos y convenios?', a: 'Sí, cada profesional e institución indica en su perfil los seguros médicos y convenios con los que opera.' }
]

const openFaq = ref<number | null>(0)

function toggleFaq(index: number): void {
  openFaq.value = openFaq.value === index ? null : index
}
</script>

<template>
  <main id="home" class="flex flex-col gap-10 bg-neutral-950 font-sans text-neutral-400 antialiased lg:gap-14">

    <!-- Hero -->
    <section class="relative flex min-h-[calc(100svh-3.75rem)] items-center overflow-hidden border-b border-[#6A5ACD]/20">
      <div aria-hidden="true" class="pointer-events-none absolute inset-0">
        <div class="absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#6A5ACD]/20 blur-3xl"></div>
        <div class="absolute -bottom-40 right-0 h-72 w-72 rounded-full bg-[#B8A7FF]/10 blur-3xl"></div>
      </div>

      <div class="relative mx-auto w-full max-w-4xl px-5 py-24 text-center lg:py-32">
        <h1 class="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
          Agenda médica <span class="text-[#B8A7FF]">sin filas</span> ni llamadas
        </h1>

        <p class="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-neutral-400 sm:text-xl">
          MiTurno conecta pacientes, clínicas y profesionales en una sola plataforma.
          Reserva, administra y consulta tus turnos médicos en tiempo real, desde donde estés.
        </p>

        <div class="mt-9 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            class="inline-flex items-center justify-center rounded-lg bg-[#6A5ACD] px-7 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-[#7c6dd8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8A7FF] focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950"
            @click="goToBooking()"
          >
            Reservar cita ahora
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-lg border border-[#6A5ACD]/40 bg-neutral-900 px-7 py-3.5 text-base font-semibold text-white transition hover:border-[#6A5ACD]/70 hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8A7FF] focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950"
            @click="scrollTo('especialidades')"
          >
            Ver especialidades
            <IconArrowRight class="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>

    <!-- Accesos / Portales -->
    <section class="border-b border-[#6A5ACD]/20 py-16 lg:py-20">
      <div class="mx-auto w-full max-w-5xl px-5">
        <header class="mx-auto mb-10 max-w-2xl text-center">
          <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8A7FF]">Accesos</p>
          <h2 class="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Ingresa a tu portal</h2>
          <p class="mt-2 text-sm text-neutral-400">Pacientes, clínicas y administradores acceden con la cuenta asignada por su institución.</p>
        </header>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <RouterLink
            v-for="portal in portals"
            :key="portal.title"
            :to="portal.to"
            class="group rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900 p-5 transition duration-300 hover:-translate-y-0.5 hover:border-[#6A5ACD]/50 hover:bg-neutral-800/80"
          >
            <div class="flex h-11 w-11 items-center justify-center rounded-xl border border-[#6A5ACD]/40 bg-[#6A5ACD]/15 text-[#B8A7FF]">
              <component :is="portal.icon" class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-base font-bold text-white">{{ portal.title }}</h3>
            <p class="mt-1 text-sm leading-relaxed text-neutral-400">{{ portal.desc }}</p>
            <span class="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#B8A7FF] transition-transform group-hover:translate-x-1">
              Ingresar <IconArrowRight class="h-4 w-4" />
            </span>
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- Especialidades -->
    <section id="especialidades" class="border-b border-[#6A5ACD]/20 py-16 lg:py-20">
      <div class="mx-auto w-full max-w-5xl px-5">
        <header class="mx-auto mb-10 max-w-2xl text-center">
          <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8A7FF]">Especialidades médicas</p>
          <h2 class="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Encuentra al especialista que necesitas</h2>
          <p class="mt-2 text-sm text-neutral-400">Profesionales certificados listos para atenderte con la más alta calidad humana y tecnológica.</p>
        </header>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <button
            v-for="spec in specialties"
            :key="spec.id"
            type="button"
            class="group flex h-full flex-col justify-between rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900 p-5 text-left transition duration-300 hover:-translate-y-0.5 hover:border-[#6A5ACD]/50 hover:bg-neutral-800/80"
            @click="goToBooking()"
          >
            <div>
              <div class="flex h-12 w-12 items-center justify-center rounded-xl border border-[#6A5ACD]/40 bg-[#6A5ACD]/15 text-[#B8A7FF] transition-transform group-hover:scale-105">
                <component :is="spec.icon" class="h-6 w-6" />
              </div>
              <h3 class="mt-4 text-lg font-bold text-white">{{ spec.name }}</h3>
              <p class="mt-1.5 text-sm leading-relaxed text-neutral-400">{{ spec.desc }}</p>
            </div>
            <div class="mt-5 flex items-center justify-end border-t border-white/10 pt-4">
              <span class="inline-flex items-center gap-1.5 text-sm font-bold text-[#B8A7FF] transition-transform group-hover:translate-x-1">
                Agendar turno <IconArrowRight class="h-4 w-4" />
              </span>
            </div>
          </button>
        </div>
      </div>
    </section>

    <!-- Beneficios -->
    <section id="beneficios" class="border-b border-[#6A5ACD]/20 py-16 lg:py-20">
      <div class="mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-10 px-5 lg:grid-cols-2">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8A7FF]">¿Por qué elegir MiTurno?</p>
          <h2 class="mt-2 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
            Una experiencia de salud moderna, rápida y sin esperas
          </h2>
          <p class="mt-3 max-w-lg text-sm leading-relaxed text-neutral-400">
            Eliminamos las llamadas perdidas y las largas filas en recepción. Gestiona toda tu agenda médica desde la palma de tu mano.
          </p>

          <ul class="mt-6 space-y-4">
            <li v-for="benefit in benefits" :key="benefit.title" class="flex items-start gap-3">
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#6A5ACD]/40 bg-[#6A5ACD]/15 text-[#B8A7FF]">
                <component :is="benefit.icon" class="h-5 w-5" />
              </span>
              <div>
                <h3 class="text-sm font-bold text-white">{{ benefit.title }}</h3>
                <p class="mt-0.5 text-sm leading-relaxed text-neutral-400">{{ benefit.desc }}</p>
              </div>
            </li>
          </ul>
        </div>

        <div class="relative overflow-hidden rounded-2xl border border-[#6A5ACD]/30 bg-neutral-900 p-6 shadow-2xl sm:p-8">
          <div aria-hidden="true" class="pointer-events-none absolute -bottom-16 -right-16 h-56 w-56 rounded-full bg-[#6A5ACD]/20 blur-2xl"></div>
          <div class="relative">
            <span class="flex h-11 w-11 items-center justify-center rounded-xl border border-[#6A5ACD]/40 bg-[#6A5ACD]/15 text-[#B8A7FF]">
              <IconAccountGroupOutline class="h-5 w-5" />
            </span>
            <h3 class="mt-5 text-xl font-bold text-white">¿Eres profesional de la salud o clínica?</h3>
            <p class="mt-2 max-w-md text-sm leading-relaxed text-neutral-400">
              Optimiza la gestión de pacientes, reduce el ausentismo y digitaliza tu consultorio con nuestras herramientas avanzadas para profesionales.
            </p>
            <button
              type="button"
              class="mt-6 inline-flex items-center justify-center rounded-lg border border-[#6A5ACD]/50 bg-[#6A5ACD]/15 px-5 py-2.5 text-sm font-semibold text-[#B8A7FF] transition hover:bg-[#6A5ACD]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8A7FF] focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950"
              @click="goTo('/registro?tipo=clinica')"
            >
              Unirme como profesional
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Cómo funciona -->
    <section id="como-funciona" class="border-b border-[#6A5ACD]/20 py-16 lg:py-20">
      <div class="mx-auto w-full max-w-5xl px-5">
        <header class="mx-auto mb-10 max-w-2xl text-center">
          <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8A7FF]">Paso a paso</p>
          <h2 class="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Cómo funciona MiTurno</h2>
          <p class="mt-2 text-sm text-neutral-400">Reservar tu cita médica nunca fue tan sencillo y transparente.</p>
        </header>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <article
            v-for="step in steps"
            :key="step.num"
            class="flex items-start gap-3 rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900 p-5 transition duration-300 hover:border-[#6A5ACD]/50 hover:bg-neutral-800/80"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#6A5ACD] text-sm font-extrabold text-white">
              {{ step.num }}
            </span>
            <div>
              <h3 class="text-base font-bold text-white">{{ step.title }}</h3>
              <p class="mt-1 text-sm leading-relaxed text-neutral-400">{{ step.desc }}</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="border-b border-[#6A5ACD]/20 py-16 lg:py-20">
      <div class="mx-auto w-full max-w-3xl px-5">
        <header class="mx-auto mb-10 max-w-2xl text-center">
          <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8A7FF]">Preguntas frecuentes</p>
          <h2 class="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Resolvemos tus dudas</h2>
          <p class="mt-2 text-sm text-neutral-400">Todo lo que necesitas saber sobre el uso de la plataforma MiTurno.</p>
        </header>

        <div class="space-y-3">
          <div
            v-for="(faq, index) in faqs"
            :key="faq.q"
            class="overflow-hidden rounded-xl border border-[#6A5ACD]/20 bg-neutral-900"
          >
            <h3>
              <button
                type="button"
                class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                :aria-expanded="openFaq === index"
                :aria-controls="`faq-panel-${index}`"
                :id="`faq-trigger-${index}`"
                @click="toggleFaq(index)"
              >
                <span class="text-sm font-semibold text-white">{{ faq.q }}</span>
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#6A5ACD]/40 bg-[#6A5ACD]/15 text-[#B8A7FF]">
                  <IconMinus v-if="openFaq === index" class="h-4 w-4" />
                  <IconPlus v-else class="h-4 w-4" />
                </span>
              </button>
            </h3>
            <div
              v-show="openFaq === index"
              :id="`faq-panel-${index}`"
              role="region"
              :aria-labelledby="`faq-trigger-${index}`"
              class="px-5 pb-4"
            >
              <p class="text-sm leading-relaxed text-neutral-400">{{ faq.a }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA final -->
    <section class="py-16 lg:py-20">
      <div class="mx-auto w-full max-w-5xl px-5">
        <div class="relative overflow-hidden rounded-2xl border border-[#6A5ACD]/25 bg-neutral-900 px-6 py-12 text-center">
          <div aria-hidden="true" class="pointer-events-none absolute inset-0">
            <div class="absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-[#6A5ACD]/25 blur-3xl"></div>
          </div>
          <div class="relative">
            <IconCalendarBlankOutline class="mx-auto h-8 w-8 text-[#B8A7FF]" />
            <h2 class="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Comienza a cuidar tu salud hoy mismo</h2>
            <p class="mx-auto mt-2 max-w-md text-sm text-neutral-400">
              Reserva tu primer turno en segundos con los mejores profesionales médicos de tu zona.
            </p>
            <div class="mt-6 flex justify-center">
              <button
                type="button"
                class="inline-flex items-center justify-center rounded-lg bg-[#6A5ACD] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7c6dd8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8A7FF] focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950"
                @click="goToBooking()"
              >
                Reservar cita ahora
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <AppFooter />
  </main>
</template>
