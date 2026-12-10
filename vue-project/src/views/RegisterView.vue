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

type Mode = 'patient' | 'clinic'

const router = useRouter()
const route = useRoute()
const auth = useAuth()

const mode = ref<Mode>(route.query.tipo === 'clinica' ? 'clinic' : 'patient')
const serverError = ref('')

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
  <main class="min-h-screen bg-slate-950 px-4 py-10 text-white sm:py-14">
    <div class="mx-auto w-full max-w-4xl">
      <RouterLink to="/" class="mb-8 flex items-center justify-center gap-3">
        <img src="@/assets/logoMI.png" alt="MiTurno" class="h-10 w-auto" />
        <span class="text-2xl font-extrabold tracking-tight">MiTurno</span>
      </RouterLink>

      <section class="overflow-hidden rounded-3xl bg-white text-slate-800 shadow-2xl">
        <header class="border-b border-slate-100 bg-slate-50/70 px-6 py-7 sm:px-8">
          <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">
            Acceso autoservicio
          </p>
          <h1 class="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Crea tu cuenta
          </h1>
          <p class="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
            Regístrate como paciente o como clínica. Puedes usar tu correo,
            incluido Gmail, o un nombre de usuario normal.
          </p>

          <div class="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              class="flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition"
              :class="
                mode === 'patient'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              "
              @click="switchMode('patient')"
            >
              <IconAccountPlusOutline class="h-5 w-5 shrink-0" />
              <span>
                <span class="block text-sm font-bold">Soy paciente</span>
                <span class="block text-xs opacity-70">Crea tu perfil y accede a tus citas</span>
              </span>
            </button>

            <button
              type="button"
              class="flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition"
              :class="
                mode === 'clinic'
                  ? 'border-sky-300 bg-sky-50 text-sky-900 ring-2 ring-sky-500/20'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              "
              @click="switchMode('clinic')"
            >
              <IconHospitalBuilding class="h-5 w-5 shrink-0" />
              <span>
                <span class="block text-sm font-bold">Soy clínica</span>
                <span class="block text-xs opacity-70">Crea la institución y su administrador</span>
              </span>
            </button>
          </div>
        </header>

        <div class="px-6 py-7 sm:px-8">
          <AppAlert v-if="serverError" tone="danger" title="No se pudo completar el registro">
            {{ serverError }}
          </AppAlert>

          <form
            v-if="mode === 'patient'"
            class="mt-5 space-y-6"
            novalidate
            @submit="submitPatient"
          >
            <div>
              <h2 class="text-lg font-bold text-slate-900">Datos de acceso</h2>
              <p class="mt-1 text-sm text-slate-500">
                Usa al menos un usuario o correo. La contraseña debe tener 8 caracteres o más.
              </p>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block text-sm font-medium text-slate-700">
                Usuario
                <input
                  v-model="patientUsername"
                  v-bind="patientUsernameAttrs"
                  type="text"
                  autocomplete="username"
                  class="app-input mt-1.5 w-full"
                  placeholder="juan.perez"
                />
                <span v-if="patientForm.errors.value.username" class="mt-1 block text-sm text-rose-600">
                  {{ patientForm.errors.value.username }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Correo electrónico
                <input
                  v-model="patientEmail"
                  v-bind="patientEmailAttrs"
                  type="email"
                  autocomplete="email"
                  class="app-input mt-1.5 w-full"
                  placeholder="juan.perez@gmail.com"
                />
                <span v-if="patientForm.errors.value.email" class="mt-1 block text-sm text-rose-600">
                  {{ patientForm.errors.value.email }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Contraseña
                <input
                  v-model="patientPassword"
                  v-bind="patientPasswordAttrs"
                  type="password"
                  autocomplete="new-password"
                  class="app-input mt-1.5 w-full"
                  placeholder="••••••••"
                />
                <span v-if="patientForm.errors.value.password" class="mt-1 block text-sm text-rose-600">
                  {{ patientForm.errors.value.password }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Confirmar contraseña
                <input
                  v-model="patientConfirm"
                  v-bind="patientConfirmAttrs"
                  type="password"
                  autocomplete="new-password"
                  class="app-input mt-1.5 w-full"
                  placeholder="••••••••"
                />
                <span v-if="patientForm.errors.value.confirmPassword" class="mt-1 block text-sm text-rose-600">
                  {{ patientForm.errors.value.confirmPassword }}
                </span>
              </label>
            </div>

            <div class="border-t border-slate-100 pt-6">
              <h2 class="text-lg font-bold text-slate-900">Datos del paciente</h2>
              <p class="mt-1 text-sm text-slate-500">
                Este registro es el que se usará para tus citas y tu historial.
              </p>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block text-sm font-medium text-slate-700">
                Nombre
                <input
                  v-model="patientFirstName"
                  v-bind="patientFirstNameAttrs"
                  type="text"
                  autocomplete="given-name"
                  class="app-input mt-1.5 w-full"
                  placeholder="Juan"
                />
                <span v-if="patientForm.errors.value.firstName" class="mt-1 block text-sm text-rose-600">
                  {{ patientForm.errors.value.firstName }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Apellido
                <input
                  v-model="patientLastName"
                  v-bind="patientLastNameAttrs"
                  type="text"
                  autocomplete="family-name"
                  class="app-input mt-1.5 w-full"
                  placeholder="Pérez"
                />
                <span v-if="patientForm.errors.value.lastName" class="mt-1 block text-sm text-rose-600">
                  {{ patientForm.errors.value.lastName }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Fecha de nacimiento
                <input
                  v-model="patientBirthDate"
                  v-bind="patientBirthDateAttrs"
                  type="date"
                  class="app-input mt-1.5 w-full"
                />
                <span v-if="patientForm.errors.value.birthDate" class="mt-1 block text-sm text-rose-600">
                  {{ patientForm.errors.value.birthDate }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Documento de identidad
                <input
                  v-model="patientNationalId"
                  v-bind="patientNationalIdAttrs"
                  type="text"
                  class="app-input mt-1.5 w-full"
                  placeholder="001-010190-0001A"
                />
                <span v-if="patientForm.errors.value.nationalId" class="mt-1 block text-sm text-rose-600">
                  {{ patientForm.errors.value.nationalId }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Teléfono
                <input
                  v-model="patientPhone"
                  v-bind="patientPhoneAttrs"
                  type="tel"
                  autocomplete="tel"
                  class="app-input mt-1.5 w-full"
                  placeholder="+505 8888-0000"
                />
                <span v-if="patientForm.errors.value.phone" class="mt-1 block text-sm text-rose-600">
                  {{ patientForm.errors.value.phone }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Dirección
                <input
                  v-model="patientAddress"
                  v-bind="patientAddressAttrs"
                  type="text"
                  autocomplete="street-address"
                  class="app-input mt-1.5 w-full"
                  placeholder="Managua, Nicaragua"
                />
                <span v-if="patientForm.errors.value.address" class="mt-1 block text-sm text-rose-600">
                  {{ patientForm.errors.value.address }}
                </span>
              </label>
            </div>

            <button
              type="submit"
              :disabled="patientForm.isSubmitting.value"
              class="inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ patientForm.isSubmitting.value ? 'Creando cuenta…' : 'Crear cuenta de paciente' }}
            </button>
          </form>

          <form
            v-else
            class="mt-5 space-y-6"
            novalidate
            @submit="submitClinic"
          >
            <div>
              <h2 class="text-lg font-bold text-slate-900">Datos de la clínica</h2>
              <p class="mt-1 text-sm text-slate-500">
                El código es opcional; si no lo indicas, se genera desde el nombre.
              </p>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block text-sm font-medium text-slate-700 sm:col-span-2">
                Nombre de la clínica
                <input
                  v-model="clinicName"
                  v-bind="clinicNameAttrs"
                  type="text"
                  class="app-input mt-1.5 w-full"
                  placeholder="Clínica San José"
                />
                <span v-if="clinicForm.errors.value.name" class="mt-1 block text-sm text-rose-600">
                  {{ clinicForm.errors.value.name }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Código
                <input
                  v-model="clinicCode"
                  v-bind="clinicCodeAttrs"
                  type="text"
                  class="app-input mt-1.5 w-full uppercase"
                  placeholder="CLINICA-SAN-JOSE"
                />
                <span v-if="clinicForm.errors.value.code" class="mt-1 block text-sm text-rose-600">
                  {{ clinicForm.errors.value.code }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Teléfono
                <input
                  v-model="clinicPhone"
                  v-bind="clinicPhoneAttrs"
                  type="tel"
                  autocomplete="tel"
                  class="app-input mt-1.5 w-full"
                  placeholder="+505 2222-0000"
                />
                <span v-if="clinicForm.errors.value.phone" class="mt-1 block text-sm text-rose-600">
                  {{ clinicForm.errors.value.phone }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700 sm:col-span-2">
                Dirección
                <input
                  v-model="clinicAddress"
                  v-bind="clinicAddressAttrs"
                  type="text"
                  autocomplete="street-address"
                  class="app-input mt-1.5 w-full"
                  placeholder="Av. Central 123, Managua"
                />
                <span v-if="clinicForm.errors.value.address" class="mt-1 block text-sm text-rose-600">
                  {{ clinicForm.errors.value.address }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700 sm:col-span-2">
                Correo de la clínica
                <input
                  v-model="clinicEmail"
                  v-bind="clinicEmailAttrs"
                  type="email"
                  autocomplete="email"
                  class="app-input mt-1.5 w-full"
                  placeholder="contacto@clinica.com"
                />
                <span v-if="clinicForm.errors.value.email" class="mt-1 block text-sm text-rose-600">
                  {{ clinicForm.errors.value.email }}
                </span>
              </label>
            </div>

            <div class="border-t border-slate-100 pt-6">
              <h2 class="text-lg font-bold text-slate-900">Cuenta del administrador</h2>
              <p class="mt-1 text-sm text-slate-500">
                Esta cuenta podrá gestionar la agenda, el personal y los pacientes de la clínica.
              </p>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block text-sm font-medium text-slate-700">
                Usuario administrador
                <input
                  v-model="clinicAdminUsername"
                  v-bind="clinicAdminUsernameAttrs"
                  type="text"
                  autocomplete="username"
                  class="app-input mt-1.5 w-full"
                  placeholder="admin.clinica"
                />
                <span v-if="clinicForm.errors.value.adminUsername" class="mt-1 block text-sm text-rose-600">
                  {{ clinicForm.errors.value.adminUsername }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Correo del administrador
                <input
                  v-model="clinicAdminEmail"
                  v-bind="clinicAdminEmailAttrs"
                  type="email"
                  autocomplete="email"
                  class="app-input mt-1.5 w-full"
                  placeholder="admin@clinica.com"
                />
                <span v-if="clinicForm.errors.value.adminEmail" class="mt-1 block text-sm text-rose-600">
                  {{ clinicForm.errors.value.adminEmail }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Contraseña
                <input
                  v-model="clinicPassword"
                  v-bind="clinicPasswordAttrs"
                  type="password"
                  autocomplete="new-password"
                  class="app-input mt-1.5 w-full"
                  placeholder="••••••••"
                />
                <span v-if="clinicForm.errors.value.password" class="mt-1 block text-sm text-rose-600">
                  {{ clinicForm.errors.value.password }}
                </span>
              </label>

              <label class="block text-sm font-medium text-slate-700">
                Confirmar contraseña
                <input
                  v-model="clinicConfirm"
                  v-bind="clinicConfirmAttrs"
                  type="password"
                  autocomplete="new-password"
                  class="app-input mt-1.5 w-full"
                  placeholder="••••••••"
                />
                <span v-if="clinicForm.errors.value.confirmPassword" class="mt-1 block text-sm text-rose-600">
                  {{ clinicForm.errors.value.confirmPassword }}
                </span>
              </label>
            </div>

            <button
              type="submit"
              :disabled="clinicForm.isSubmitting.value"
              class="inline-flex w-full items-center justify-center rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ clinicForm.isSubmitting.value ? 'Creando clínica…' : 'Crear clínica y administrador' }}
            </button>
          </form>

          <p class="mt-6 text-center text-sm text-slate-500">
            ¿Ya tienes cuenta?
            <RouterLink to="/login" class="font-semibold text-emerald-700 hover:text-emerald-800">
              Inicia sesión
            </RouterLink>
          </p>
        </div>
      </section>
    </div>
  </main>
</template>
