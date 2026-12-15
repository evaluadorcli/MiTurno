<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import AppAlert from '@/components/ui/AppAlert.vue'
import { useAuth } from '@/features/auth/composables/useAuth'
import { defaultPortalForRole } from '@/features/auth/portal'
import type {
  RegisterClinicPayload,
  RegisterPatientPayload,
} from '@/features/auth/types'
import { ApiError } from '@/services/http'
import IconAccountPlusOutline from '~icons/mdi/account-plus-outline'
import IconHospitalBuilding from '~icons/mdi/hospital-building'
import IconEyeOutline from '~icons/mdi/eye-outline'
import IconEyeOffOutline from '~icons/mdi/eye-off-outline'
import IconCheck from '~icons/mdi/check'
import IconArrowRight from '~icons/mdi/arrow-right'
import IconShieldLockOutline from '~icons/mdi/shield-lock-outline'
import IconAccountOutline from '~icons/mdi/account-outline'
import IconAccountGroupOutline from '~icons/mdi/account-group-outline'

type Mode = 'patient' | 'clinic'

const router = useRouter()
const route = useRoute()
const auth = useAuth()

const mode = ref<Mode>(route.query.tipo === 'clinica' ? 'clinic' : 'patient')
const serverError = ref('')

const showPatientPassword = ref(false)
const showPatientConfirm = ref(false)
const showClinicPassword = ref(false)
const showClinicConfirm = ref(false)

const optionalEmail = z.union([
  z.literal(''),
  z.string().email('Ingresa un correo válido').max(150),
])

const optionalUsername = z.union([
  z.literal(''),
  z
    .string()
    .min(3, 'El usuario debe tener al menos 3 caracteres')
    .max(80, 'Máximo 80 caracteres')
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      'Solo letras, números, puntos, guiones y guiones bajos',
    ),
])

const patientSchema = toTypedSchema(
  z
    .object({
      username: optionalUsername.optional(),
      email: optionalEmail.optional(),
      password: z
        .string()
        .min(8, 'La contraseña debe tener al menos 8 caracteres')
        .max(128, 'Máximo 128 caracteres'),
      confirmPassword: z.string().min(1, 'Confirma tu contraseña'),
      firstName: z.string().min(1, 'Ingresa tu nombre').max(100),
      lastName: z.string().min(1, 'Ingresa tu apellido').max(100),
      nationalId: z.string().max(30, 'Máximo 30 caracteres').optional(),
      birthDate: z.string().min(1, 'Selecciona tu fecha de nacimiento'),
      phone: z.string().max(30, 'Máximo 30 caracteres').optional(),
      address: z.string().max(500, 'Máximo 500 caracteres').optional(),
    })
    .refine((values) => Boolean(values.username?.trim() || values.email?.trim()), {
      message: 'Ingresa un usuario o un correo electrónico',
      path: ['username'],
    })
    .refine((values) => values.password === values.confirmPassword, {
      message: 'Las contraseñas no coinciden',
      path: ['confirmPassword'],
    }),
)

const clinicSchema = toTypedSchema(
  z
    .object({
      name: z.string().min(1, 'Ingresa el nombre de la clínica').max(150),
      code: z
        .union([
          z.literal(''),
          z
            .string()
            .max(30, 'Máximo 30 caracteres')
            .regex(/^[a-zA-Z0-9-]+$/, 'Solo letras, números y guiones'),
        ])
        .optional(),
      address: z.string().min(1, 'Ingresa la dirección').max(500),
      phone: z.string().max(30, 'Máximo 30 caracteres').optional(),
      email: optionalEmail.optional(),
      adminUsername: optionalUsername.optional(),
      adminEmail: optionalEmail.optional(),
      password: z
        .string()
        .min(8, 'La contraseña debe tener al menos 8 caracteres')
        .max(128, 'Máximo 128 caracteres'),
      confirmPassword: z.string().min(1, 'Confirma tu contraseña'),
    })
    .refine(
      (values) =>
        Boolean(
          values.adminUsername?.trim() ||
            values.adminEmail?.trim() ||
            values.email?.trim(),
        ),
      {
        message: 'Ingresa un usuario o correo para el administrador',
        path: ['adminUsername'],
      },
    )
    .refine((values) => values.password === values.confirmPassword, {
      message: 'Las contraseñas no coinciden',
      path: ['confirmPassword'],
    }),
)

const patientForm = useForm({ validationSchema: patientSchema })
const clinicForm = useForm({ validationSchema: clinicSchema })

const [patientUsername, patientUsernameAttrs] = patientForm.defineField('username')
const [patientEmail, patientEmailAttrs] = patientForm.defineField('email')
const [patientPassword, patientPasswordAttrs] = patientForm.defineField('password')
const [patientConfirm, patientConfirmAttrs] = patientForm.defineField('confirmPassword')
const [patientFirstName, patientFirstNameAttrs] = patientForm.defineField('firstName')
const [patientLastName, patientLastNameAttrs] = patientForm.defineField('lastName')
const [patientNationalId, patientNationalIdAttrs] = patientForm.defineField('nationalId')
const [patientBirthDate, patientBirthDateAttrs] = patientForm.defineField('birthDate')
const [patientPhone, patientPhoneAttrs] = patientForm.defineField('phone')
const [patientAddress, patientAddressAttrs] = patientForm.defineField('address')

const [clinicName, clinicNameAttrs] = clinicForm.defineField('name')
const [clinicCode, clinicCodeAttrs] = clinicForm.defineField('code')
const [clinicAddress, clinicAddressAttrs] = clinicForm.defineField('address')
const [clinicPhone, clinicPhoneAttrs] = clinicForm.defineField('phone')
const [clinicEmail, clinicEmailAttrs] = clinicForm.defineField('email')
const [clinicAdminUsername, clinicAdminUsernameAttrs] = clinicForm.defineField('adminUsername')
const [clinicAdminEmail, clinicAdminEmailAttrs] = clinicForm.defineField('adminEmail')
const [clinicPassword, clinicPasswordAttrs] = clinicForm.defineField('password')
const [clinicConfirm, clinicConfirmAttrs] = clinicForm.defineField('confirmPassword')

const inputBase =
  'mt-1.5 w-full rounded-lg border bg-neutral-950 px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 transition focus:outline-none focus:ring-2'

function inputClass(hasError: unknown): string {
  return `${inputBase} ${
    hasError
      ? 'border-rose-500/60 focus:ring-rose-500/20'
      : 'border-[#6A5ACD]/25 focus:border-[#6A5ACD]/60 focus:ring-[#6A5ACD]/30'
  }`
}

function meetsMinLength(value?: string): boolean {
  return (value?.length ?? 0) >= 8
}

function optional(value?: string | null): string | undefined {
  const normalized = value?.trim()
  return normalized ? normalized : undefined
}

function switchMode(next: Mode): void {
  mode.value = next
  serverError.value = ''
}

const submitPatient = patientForm.handleSubmit(async (values) => {
  serverError.value = ''

  const payload: RegisterPatientPayload = {
    username: optional(values.username),
    email: optional(values.email),
    password: values.password,
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    nationalId: optional(values.nationalId),
    birthDate: values.birthDate,
    phone: optional(values.phone),
    address: optional(values.address),
  }

  try {
    await auth.registerPatient(payload)
    await router.replace(defaultPortalForRole(auth.user.value?.role))
  } catch (error) {
    serverError.value =
      error instanceof ApiError ? error.message : 'No se pudo crear la cuenta'
  }
})

const submitClinic = clinicForm.handleSubmit(async (values) => {
  serverError.value = ''

  const payload: RegisterClinicPayload = {
    name: values.name.trim(),
    code: optional(values.code),
    address: values.address.trim(),
    phone: optional(values.phone),
    email: optional(values.email),
    adminUsername: optional(values.adminUsername),
    adminEmail: optional(values.adminEmail),
    password: values.password,
  }

  try {
    await auth.registerClinic(payload)
    await router.replace(defaultPortalForRole(auth.user.value?.role))
  } catch (error) {
    serverError.value =
      error instanceof ApiError ? error.message : 'No se pudo crear la clínica'
  }
})

</script>

<template>
  <main class="min-h-screen bg-neutral-950 text-neutral-300">
    <div class="mx-auto grid min-h-screen w-full max-w-6xl lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">

      <!-- Panel de marca -->
      <aside class="relative hidden overflow-hidden bg-gradient-to-br from-[#6A5ACD] via-[#4b3f8f] to-[#2A2455] p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden="true" class="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#B8A7FF]/25 blur-3xl"></div>
        <div aria-hidden="true" class="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"></div>

        <RouterLink to="/" class="relative flex items-center gap-3">
          <img src="@/assets/logo-isotipo.jpg" class="h-10 w-10 rounded-lg object-contain mix-blend-screen" alt="Isotipo MiTurno" />
          <span class="text-lg font-extrabold tracking-tight">MiTurno</span>
        </RouterLink>

        <div class="relative my-10">
          <h1 class="text-3xl font-extrabold leading-tight tracking-tight">Únete a MiTurno</h1>
          <p class="mt-3 max-w-sm text-sm leading-relaxed text-white/70">
            Gestiona tus citas médicas de forma simple, segura y en tiempo real.
            Elige el tipo de cuenta y completa tu perfil.
          </p>
        </div>

        <p class="relative flex items-center gap-2 text-xs text-white/60">
          <IconShieldLockOutline class="h-4 w-4" />
          Tus datos se protegen con acceso autorizado.
        </p>
      </aside>

      <!-- Formulario -->
      <section class="flex items-center justify-center px-4 py-10 sm:px-8 lg:py-14">
        <div class="w-full max-w-md">
          <RouterLink to="/" class="mb-8 flex items-center justify-center gap-3 lg:hidden">
            <img src="@/assets/logo-isotipo.jpg" class="h-9 w-9 rounded-lg object-contain mix-blend-screen" alt="Isotipo MiTurno" />
            <span class="text-lg font-extrabold tracking-tight text-white">MiTurno</span>
          </RouterLink>

          <header class="text-center lg:text-left">
            <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8A7FF]">Registro</p>
            <h1 class="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Crea tu cuenta</h1>
            <p class="mt-2 text-sm text-neutral-400">
              Regístrate como paciente o clínica. Puedes usar tu correo, incluido Gmail, o un nombre de usuario.
            </p>
          </header>

          <!-- Selector de tipo de cuenta -->
          <div class="mt-6 grid grid-cols-2 gap-1 rounded-xl border border-[#6A5ACD]/25 bg-neutral-900 p-1">
            <button
              type="button"
              class="flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition"
              :class="mode === 'patient' ? 'bg-[#6A5ACD] text-white shadow-sm' : 'text-neutral-400 hover:text-white'"
              :aria-pressed="mode === 'patient'"
              @click="switchMode('patient')"
            >
              <IconAccountPlusOutline class="h-4 w-4" />
              Paciente
            </button>
            <button
              type="button"
              class="flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition"
              :class="mode === 'clinic' ? 'bg-[#6A5ACD] text-white shadow-sm' : 'text-neutral-400 hover:text-white'"
              :aria-pressed="mode === 'clinic'"
              @click="switchMode('clinic')"
            >
              <IconHospitalBuilding class="h-4 w-4" />
              Clínica
            </button>
          </div>

          <div v-if="serverError" class="mt-5">
            <AppAlert tone="danger" title="No se pudo completar el registro">
              {{ serverError }}
            </AppAlert>
          </div>

          <!-- Registro de paciente -->
          <form v-if="mode === 'patient'" class="mt-6 space-y-5" novalidate @submit="submitPatient">
            <section class="rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900/60 p-5">
              <div class="flex items-start gap-3">
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6A5ACD] text-xs font-bold text-white">1</span>
                <div>
                  <h2 class="flex items-center gap-2 text-base font-bold text-white">
                    <IconAccountOutline class="h-4 w-4 text-[#B8A7FF]" />
                    Datos de acceso
                  </h2>
                  <p class="mt-0.5 text-xs text-neutral-400">Usa al menos un usuario o correo. La contraseña debe tener 8 caracteres o más.</p>
                </div>
              </div>

              <div class="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label for="patient-username" class="block text-sm font-medium text-neutral-200">
                    Usuario <span class="text-[11px] font-normal text-neutral-500">(opcional si usas correo)</span>
                  </label>
                  <input
                    id="patient-username"
                    v-model="patientUsername"
                    v-bind="patientUsernameAttrs"
                    type="text"
                    autocomplete="username"
                    placeholder="juan.perez"
                    :class="inputClass(patientForm.errors.value.username)"
                    :aria-invalid="Boolean(patientForm.errors.value.username)"
                    :aria-describedby="patientForm.errors.value.username ? 'patient-username-error' : undefined"
                  />
                  <p v-if="patientForm.errors.value.username" id="patient-username-error" class="mt-1.5 text-xs text-rose-400">
                    {{ patientForm.errors.value.username }}
                  </p>
                </div>

                <div>
                  <label for="patient-email" class="block text-sm font-medium text-neutral-200">
                    Correo electrónico <span class="text-[11px] font-normal text-neutral-500">(opcional)</span>
                  </label>
                  <input
                    id="patient-email"
                    v-model="patientEmail"
                    v-bind="patientEmailAttrs"
                    type="email"
                    autocomplete="email"
                    placeholder="juan.perez@gmail.com"
                    :class="inputClass(patientForm.errors.value.email)"
                    :aria-invalid="Boolean(patientForm.errors.value.email)"
                    :aria-describedby="patientForm.errors.value.email ? 'patient-email-error' : undefined"
                  />
                  <p v-if="patientForm.errors.value.email" id="patient-email-error" class="mt-1.5 text-xs text-rose-400">
                    {{ patientForm.errors.value.email }}
                  </p>
                </div>

                <div>
                  <label for="patient-password" class="block text-sm font-medium text-neutral-200">Contraseña</label>
                  <div class="relative">
                    <input
                      id="patient-password"
                      v-model="patientPassword"
                      v-bind="patientPasswordAttrs"
                      :type="showPatientPassword ? 'text' : 'password'"
                      autocomplete="new-password"
                      placeholder="••••••••"
                      style="padding-right: 2.75rem"
                      :class="inputClass(patientForm.errors.value.password)"
                      :aria-invalid="Boolean(patientForm.errors.value.password)"
                      :aria-describedby="patientForm.errors.value.password ? 'patient-password-error' : undefined"
                    />
                    <button
                      type="button"
                      class="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-neutral-500 transition hover:text-white"
                      :aria-label="showPatientPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                      @click="showPatientPassword = !showPatientPassword"
                    >
                      <IconEyeOffOutline v-if="showPatientPassword" class="h-4 w-4" />
                      <IconEyeOutline v-else class="h-4 w-4" />
                    </button>
                  </div>
                  <p v-if="patientForm.errors.value.password" id="patient-password-error" class="mt-1.5 text-xs text-rose-400">
                    {{ patientForm.errors.value.password }}
                  </p>
                  <p
                    class="mt-1.5 flex items-center gap-1.5 text-xs transition-colors"
                    :class="meetsMinLength(patientPassword) ? 'text-[#B8A7FF]' : 'text-neutral-500'"
                  >
                    <IconCheck class="h-3.5 w-3.5" />
                    Mínimo 8 caracteres
                  </p>
                </div>

                <div>
                  <label for="patient-confirm" class="block text-sm font-medium text-neutral-200">Confirmar contraseña</label>
                  <div class="relative">
                    <input
                      id="patient-confirm"
                      v-model="patientConfirm"
                      v-bind="patientConfirmAttrs"
                      :type="showPatientConfirm ? 'text' : 'password'"
                      autocomplete="new-password"
                      placeholder="••••••••"
                      style="padding-right: 2.75rem"
                      :class="inputClass(patientForm.errors.value.confirmPassword)"
                      :aria-invalid="Boolean(patientForm.errors.value.confirmPassword)"
                      :aria-describedby="patientForm.errors.value.confirmPassword ? 'patient-confirm-error' : undefined"
                    />
                    <button
                      type="button"
                      class="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-neutral-500 transition hover:text-white"
                      :aria-label="showPatientConfirm ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                      @click="showPatientConfirm = !showPatientConfirm"
                    >
                      <IconEyeOffOutline v-if="showPatientConfirm" class="h-4 w-4" />
                      <IconEyeOutline v-else class="h-4 w-4" />
                    </button>
                  </div>
                  <p v-if="patientForm.errors.value.confirmPassword" id="patient-confirm-error" class="mt-1.5 text-xs text-rose-400">
                    {{ patientForm.errors.value.confirmPassword }}
                  </p>
                </div>
              </div>
            </section>

            <section class="rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900/60 p-5">
              <div class="flex items-start gap-3">
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6A5ACD] text-xs font-bold text-white">2</span>
                <div>
                  <h2 class="flex items-center gap-2 text-base font-bold text-white">
                    <IconAccountOutline class="h-4 w-4 text-[#B8A7FF]" />
                    Datos del paciente
                  </h2>
                  <p class="mt-0.5 text-xs text-neutral-400">Este registro se usará para tus citas y tu historial.</p>
                </div>
              </div>

              <div class="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label for="patient-first-name" class="block text-sm font-medium text-neutral-200">
                    Nombre <span class="text-[#B8A7FF]">*</span>
                  </label>
                  <input
                    id="patient-first-name"
                    v-model="patientFirstName"
                    v-bind="patientFirstNameAttrs"
                    type="text"
                    autocomplete="given-name"
                    placeholder="Juan"
                    :class="inputClass(patientForm.errors.value.firstName)"
                    :aria-invalid="Boolean(patientForm.errors.value.firstName)"
                    :aria-describedby="patientForm.errors.value.firstName ? 'patient-first-name-error' : undefined"
                  />
                  <p v-if="patientForm.errors.value.firstName" id="patient-first-name-error" class="mt-1.5 text-xs text-rose-400">
                    {{ patientForm.errors.value.firstName }}
                  </p>
                </div>

                <div>
                  <label for="patient-last-name" class="block text-sm font-medium text-neutral-200">
                    Apellido <span class="text-[#B8A7FF]">*</span>
                  </label>
                  <input
                    id="patient-last-name"
                    v-model="patientLastName"
                    v-bind="patientLastNameAttrs"
                    type="text"
                    autocomplete="family-name"
                    placeholder="Pérez"
                    :class="inputClass(patientForm.errors.value.lastName)"
                    :aria-invalid="Boolean(patientForm.errors.value.lastName)"
                    :aria-describedby="patientForm.errors.value.lastName ? 'patient-last-name-error' : undefined"
                  />
                  <p v-if="patientForm.errors.value.lastName" id="patient-last-name-error" class="mt-1.5 text-xs text-rose-400">
                    {{ patientForm.errors.value.lastName }}
                  </p>
                </div>

                <div>
                  <label for="patient-birth-date" class="block text-sm font-medium text-neutral-200">
                    Fecha de nacimiento <span class="text-[#B8A7FF]">*</span>
                  </label>
                  <input
                    id="patient-birth-date"
                    v-model="patientBirthDate"
                    v-bind="patientBirthDateAttrs"
                    type="date"
                    :class="inputClass(patientForm.errors.value.birthDate)"
                    :aria-invalid="Boolean(patientForm.errors.value.birthDate)"
                    :aria-describedby="patientForm.errors.value.birthDate ? 'patient-birth-date-error' : undefined"
                  />
                  <p v-if="patientForm.errors.value.birthDate" id="patient-birth-date-error" class="mt-1.5 text-xs text-rose-400">
                    {{ patientForm.errors.value.birthDate }}
                  </p>
                </div>

                <div>
                  <label for="patient-national-id" class="block text-sm font-medium text-neutral-200">
                    Documento de identidad <span class="text-[11px] font-normal text-neutral-500">(opcional)</span>
                  </label>
                  <input
                    id="patient-national-id"
                    v-model="patientNationalId"
                    v-bind="patientNationalIdAttrs"
                    type="text"
                    placeholder="001-010190-0001A"
                    :class="inputClass(patientForm.errors.value.nationalId)"
                    :aria-invalid="Boolean(patientForm.errors.value.nationalId)"
                    :aria-describedby="patientForm.errors.value.nationalId ? 'patient-national-id-error' : undefined"
                  />
                  <p v-if="patientForm.errors.value.nationalId" id="patient-national-id-error" class="mt-1.5 text-xs text-rose-400">
                    {{ patientForm.errors.value.nationalId }}
                  </p>
                </div>

                <div>
                  <label for="patient-phone" class="block text-sm font-medium text-neutral-200">
                    Teléfono <span class="text-[11px] font-normal text-neutral-500">(opcional)</span>
                  </label>
                  <input
                    id="patient-phone"
                    v-model="patientPhone"
                    v-bind="patientPhoneAttrs"
                    type="tel"
                    autocomplete="tel"
                    placeholder="+505 8888-0000"
                    :class="inputClass(patientForm.errors.value.phone)"
                    :aria-invalid="Boolean(patientForm.errors.value.phone)"
                    :aria-describedby="patientForm.errors.value.phone ? 'patient-phone-error' : undefined"
                  />
                  <p v-if="patientForm.errors.value.phone" id="patient-phone-error" class="mt-1.5 text-xs text-rose-400">
                    {{ patientForm.errors.value.phone }}
                  </p>
                </div>

                <div class="sm:col-span-2">
                  <label for="patient-address" class="block text-sm font-medium text-neutral-200">
                    Dirección <span class="text-[11px] font-normal text-neutral-500">(opcional)</span>
                  </label>
                  <input
                    id="patient-address"
                    v-model="patientAddress"
                    v-bind="patientAddressAttrs"
                    type="text"
                    autocomplete="street-address"
                    placeholder="Managua, Nicaragua"
                    :class="inputClass(patientForm.errors.value.address)"
                    :aria-invalid="Boolean(patientForm.errors.value.address)"
                    :aria-describedby="patientForm.errors.value.address ? 'patient-address-error' : undefined"
                  />
                  <p v-if="patientForm.errors.value.address" id="patient-address-error" class="mt-1.5 text-xs text-rose-400">
                    {{ patientForm.errors.value.address }}
                  </p>
                </div>
              </div>
            </section>

            <button
              type="submit"
              :disabled="patientForm.isSubmitting.value"
              class="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6A5ACD] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#7c6dd8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ patientForm.isSubmitting.value ? 'Creando cuenta…' : 'Crear cuenta de paciente' }}
              <IconArrowRight v-if="!patientForm.isSubmitting.value" class="h-4 w-4" />
            </button>
          </form>

          <!-- Registro de clínica -->
          <form v-else class="mt-6 space-y-5" novalidate @submit="submitClinic">
            <section class="rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900/60 p-5">
              <div class="flex items-start gap-3">
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6A5ACD] text-xs font-bold text-white">1</span>
                <div>
                  <h2 class="flex items-center gap-2 text-base font-bold text-white">
                    <IconHospitalBuilding class="h-4 w-4 text-[#B8A7FF]" />
                    Datos de la clínica
                  </h2>
                  <p class="mt-0.5 text-xs text-neutral-400">El código es opcional; si no lo indicas, se genera desde el nombre.</p>
                </div>
              </div>

              <div class="mt-5 grid gap-4 sm:grid-cols-2">
                <div class="sm:col-span-2">
                  <label for="clinic-name" class="block text-sm font-medium text-neutral-200">
                    Nombre de la clínica <span class="text-[#B8A7FF]">*</span>
                  </label>
                  <input
                    id="clinic-name"
                    v-model="clinicName"
                    v-bind="clinicNameAttrs"
                    type="text"
                    placeholder="Clínica San José"
                    :class="inputClass(clinicForm.errors.value.name)"
                    :aria-invalid="Boolean(clinicForm.errors.value.name)"
                    :aria-describedby="clinicForm.errors.value.name ? 'clinic-name-error' : undefined"
                  />
                  <p v-if="clinicForm.errors.value.name" id="clinic-name-error" class="mt-1.5 text-xs text-rose-400">
                    {{ clinicForm.errors.value.name }}
                  </p>
                </div>

                <div>
                  <label for="clinic-code" class="block text-sm font-medium text-neutral-200">
                    Código <span class="text-[11px] font-normal text-neutral-500">(opcional)</span>
                  </label>
                  <input
                    id="clinic-code"
                    v-model="clinicCode"
                    v-bind="clinicCodeAttrs"
                    type="text"
                    placeholder="CLINICA-SAN-JOSE"
                    class="uppercase"
                    :class="inputClass(clinicForm.errors.value.code)"
                    :aria-invalid="Boolean(clinicForm.errors.value.code)"
                    :aria-describedby="clinicForm.errors.value.code ? 'clinic-code-error' : undefined"
                  />
                  <p v-if="clinicForm.errors.value.code" id="clinic-code-error" class="mt-1.5 text-xs text-rose-400">
                    {{ clinicForm.errors.value.code }}
                  </p>
                </div>

                <div>
                  <label for="clinic-phone" class="block text-sm font-medium text-neutral-200">
                    Teléfono <span class="text-[11px] font-normal text-neutral-500">(opcional)</span>
                  </label>
                  <input
                    id="clinic-phone"
                    v-model="clinicPhone"
                    v-bind="clinicPhoneAttrs"
                    type="tel"
                    autocomplete="tel"
                    placeholder="+505 2222-0000"
                    :class="inputClass(clinicForm.errors.value.phone)"
                    :aria-invalid="Boolean(clinicForm.errors.value.phone)"
                    :aria-describedby="clinicForm.errors.value.phone ? 'clinic-phone-error' : undefined"
                  />
                  <p v-if="clinicForm.errors.value.phone" id="clinic-phone-error" class="mt-1.5 text-xs text-rose-400">
                    {{ clinicForm.errors.value.phone }}
                  </p>
                </div>

                <div class="sm:col-span-2">
                  <label for="clinic-address" class="block text-sm font-medium text-neutral-200">
                    Dirección <span class="text-[#B8A7FF]">*</span>
                  </label>
                  <input
                    id="clinic-address"
                    v-model="clinicAddress"
                    v-bind="clinicAddressAttrs"
                    type="text"
                    autocomplete="street-address"
                    placeholder="Av. Central 123, Managua"
                    :class="inputClass(clinicForm.errors.value.address)"
                    :aria-invalid="Boolean(clinicForm.errors.value.address)"
                    :aria-describedby="clinicForm.errors.value.address ? 'clinic-address-error' : undefined"
                  />
                  <p v-if="clinicForm.errors.value.address" id="clinic-address-error" class="mt-1.5 text-xs text-rose-400">
                    {{ clinicForm.errors.value.address }}
                  </p>
                </div>

                <div class="sm:col-span-2">
                  <label for="clinic-email" class="block text-sm font-medium text-neutral-200">
                    Correo de la clínica <span class="text-[11px] font-normal text-neutral-500">(opcional)</span>
                  </label>
                  <input
                    id="clinic-email"
                    v-model="clinicEmail"
                    v-bind="clinicEmailAttrs"
                    type="email"
                    autocomplete="email"
                    placeholder="contacto@clinica.com"
                    :class="inputClass(clinicForm.errors.value.email)"
                    :aria-invalid="Boolean(clinicForm.errors.value.email)"
                    :aria-describedby="clinicForm.errors.value.email ? 'clinic-email-error' : undefined"
                  />
                  <p v-if="clinicForm.errors.value.email" id="clinic-email-error" class="mt-1.5 text-xs text-rose-400">
                    {{ clinicForm.errors.value.email }}
                  </p>
                </div>
              </div>
            </section>

            <section class="rounded-2xl border border-[#6A5ACD]/20 bg-neutral-900/60 p-5">
              <div class="flex items-start gap-3">
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6A5ACD] text-xs font-bold text-white">2</span>
                <div>
                  <h2 class="flex items-center gap-2 text-base font-bold text-white">
                    <IconAccountGroupOutline class="h-4 w-4 text-[#B8A7FF]" />
                    Cuenta del administrador
                  </h2>
                  <p class="mt-0.5 text-xs text-neutral-400">Esta cuenta podrá gestionar la agenda, el personal y los pacientes de la clínica.</p>
                </div>
              </div>

              <div class="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label for="clinic-admin-username" class="block text-sm font-medium text-neutral-200">
                    Usuario administrador <span class="text-[11px] font-normal text-neutral-500">(o correo)</span>
                  </label>
                  <input
                    id="clinic-admin-username"
                    v-model="clinicAdminUsername"
                    v-bind="clinicAdminUsernameAttrs"
                    type="text"
                    autocomplete="username"
                    placeholder="admin.clinica"
                    :class="inputClass(clinicForm.errors.value.adminUsername)"
                    :aria-invalid="Boolean(clinicForm.errors.value.adminUsername)"
                    :aria-describedby="clinicForm.errors.value.adminUsername ? 'clinic-admin-username-error' : undefined"
                  />
                  <p v-if="clinicForm.errors.value.adminUsername" id="clinic-admin-username-error" class="mt-1.5 text-xs text-rose-400">
                    {{ clinicForm.errors.value.adminUsername }}
                  </p>
                </div>

                <div>
                  <label for="clinic-admin-email" class="block text-sm font-medium text-neutral-200">
                    Correo del administrador <span class="text-[11px] font-normal text-neutral-500">(o usuario)</span>
                  </label>
                  <input
                    id="clinic-admin-email"
                    v-model="clinicAdminEmail"
                    v-bind="clinicAdminEmailAttrs"
                    type="email"
                    autocomplete="email"
                    placeholder="admin@clinica.com"
                    :class="inputClass(clinicForm.errors.value.adminEmail)"
                    :aria-invalid="Boolean(clinicForm.errors.value.adminEmail)"
                    :aria-describedby="clinicForm.errors.value.adminEmail ? 'clinic-admin-email-error' : undefined"
                  />
                  <p v-if="clinicForm.errors.value.adminEmail" id="clinic-admin-email-error" class="mt-1.5 text-xs text-rose-400">
                    {{ clinicForm.errors.value.adminEmail }}
                  </p>
                </div>

                <div>
                  <label for="clinic-password" class="block text-sm font-medium text-neutral-200">Contraseña</label>
                  <div class="relative">
                    <input
                      id="clinic-password"
                      v-model="clinicPassword"
                      v-bind="clinicPasswordAttrs"
                      :type="showClinicPassword ? 'text' : 'password'"
                      autocomplete="new-password"
                      placeholder="••••••••"
                      style="padding-right: 2.75rem"
                      :class="inputClass(clinicForm.errors.value.password)"
                      :aria-invalid="Boolean(clinicForm.errors.value.password)"
                      :aria-describedby="clinicForm.errors.value.password ? 'clinic-password-error' : undefined"
                    />
                    <button
                      type="button"
                      class="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-neutral-500 transition hover:text-white"
                      :aria-label="showClinicPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                      @click="showClinicPassword = !showClinicPassword"
                    >
                      <IconEyeOffOutline v-if="showClinicPassword" class="h-4 w-4" />
                      <IconEyeOutline v-else class="h-4 w-4" />
                    </button>
                  </div>
                  <p v-if="clinicForm.errors.value.password" id="clinic-password-error" class="mt-1.5 text-xs text-rose-400">
                    {{ clinicForm.errors.value.password }}
                  </p>
                  <p
                    class="mt-1.5 flex items-center gap-1.5 text-xs transition-colors"
                    :class="meetsMinLength(clinicPassword) ? 'text-[#B8A7FF]' : 'text-neutral-500'"
                  >
                    <IconCheck class="h-3.5 w-3.5" />
                    Mínimo 8 caracteres
                  </p>
                </div>

                <div>
                  <label for="clinic-confirm" class="block text-sm font-medium text-neutral-200">Confirmar contraseña</label>
                  <div class="relative">
                    <input
                      id="clinic-confirm"
                      v-model="clinicConfirm"
                      v-bind="clinicConfirmAttrs"
                      :type="showClinicConfirm ? 'text' : 'password'"
                      autocomplete="new-password"
                      placeholder="••••••••"
                      style="padding-right: 2.75rem"
                      :class="inputClass(clinicForm.errors.value.confirmPassword)"
                      :aria-invalid="Boolean(clinicForm.errors.value.confirmPassword)"
                      :aria-describedby="clinicForm.errors.value.confirmPassword ? 'clinic-confirm-error' : undefined"
                    />
                    <button
                      type="button"
                      class="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-neutral-500 transition hover:text-white"
                      :aria-label="showClinicConfirm ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                      @click="showClinicConfirm = !showClinicConfirm"
                    >
                      <IconEyeOffOutline v-if="showClinicConfirm" class="h-4 w-4" />
                      <IconEyeOutline v-else class="h-4 w-4" />
                    </button>
                  </div>
                  <p v-if="clinicForm.errors.value.confirmPassword" id="clinic-confirm-error" class="mt-1.5 text-xs text-rose-400">
                    {{ clinicForm.errors.value.confirmPassword }}
                  </p>
                </div>
              </div>
            </section>

            <button
              type="submit"
              :disabled="clinicForm.isSubmitting.value"
              class="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6A5ACD] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#7c6dd8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ clinicForm.isSubmitting.value ? 'Creando clínica…' : 'Crear clínica y administrador' }}
              <IconArrowRight v-if="!clinicForm.isSubmitting.value" class="h-4 w-4" />
            </button>
          </form>

          <p class="mt-6 text-center text-sm text-neutral-400">
            ¿Ya tienes cuenta?
            <RouterLink to="/login" class="font-semibold text-[#B8A7FF] transition-colors hover:text-white">
              Inicia sesión
            </RouterLink>
          </p>
        </div>
      </section>
    </div>
  </main>
</template>
