<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import AppAlert from '@/components/ui/AppAlert.vue'
import { useAuth } from '@/features/auth/composables/useAuth'
import { defaultPortalForRole } from '@/features/auth/portal'
import { ApiError } from '@/services/http'
import IconEyeOutline from '~icons/mdi/eye-outline'
import IconEyeOffOutline from '~icons/mdi/eye-off-outline'
import IconArrowRight from '~icons/mdi/arrow-right'
import IconShieldLockOutline from '~icons/mdi/shield-lock-outline'

const router = useRouter()
const route = useRoute()
const auth = useAuth()

const serverError = ref('')
const showPassword = ref(false)

const validationSchema = toTypedSchema(
  z.object({
    identifier: z
      .string()
      .min(1, 'Ingresa tu usuario o correo')
      .max(150, 'Máximo 150 caracteres'),
    password: z
      .string()
      .min(1, 'Ingresa tu contraseña')
      .max(128, 'Máximo 128 caracteres'),
  }),
)

const { handleSubmit, errors, defineField, isSubmitting } = useForm({ validationSchema })
const [identifier, identifierAttrs] = defineField('identifier')
const [password, passwordAttrs] = defineField('password')

const inputBase =
  'mt-1.5 w-full rounded-lg border bg-neutral-950 px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 transition focus:outline-none focus:ring-2'

function inputClass(hasError: unknown): string {
  return `${inputBase} ${
    hasError
      ? 'border-rose-500/60 focus:ring-rose-500/20'
      : 'border-[#6A5ACD]/25 focus:border-[#6A5ACD]/60 focus:ring-[#6A5ACD]/30'
  }`
}

const onSubmit = handleSubmit(async (values) => {
  serverError.value = ''

  try {
    await auth.login(values.identifier, values.password)
    const requested = typeof route.query.redirect === 'string' ? route.query.redirect : ''
    const fallback = defaultPortalForRole(auth.user.value?.role)
    await router.replace(requested && requested !== '/' ? requested : fallback)
  } catch (error) {
    serverError.value =
      error instanceof ApiError ? error.message : 'No se pudo iniciar sesión'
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
          <h1 class="text-3xl font-extrabold leading-tight tracking-tight">Bienvenido de nuevo</h1>
          <p class="mt-3 max-w-sm text-sm leading-relaxed text-white/70">
            Accede como paciente, clínica o administrador con la cuenta asignada por tu institución.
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
            <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8A7FF]">Acceso</p>
            <h1 class="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Iniciar sesión</h1>
            <p class="mt-2 text-sm text-neutral-400">
              Accede como paciente, clínica o administrador con la cuenta asignada.
            </p>
          </header>

          <div v-if="serverError" class="mt-6">
            <AppAlert tone="danger" title="No se pudo iniciar sesión">
              {{ serverError }}
            </AppAlert>
          </div>

          <form class="mt-6 space-y-5" novalidate @submit="onSubmit">
            <div>
              <label for="identifier" class="block text-sm font-medium text-neutral-200">
                Usuario o correo
              </label>
              <input
                id="identifier"
                v-model="identifier"
                v-bind="identifierAttrs"
                type="text"
                autocomplete="username"
                placeholder="usuario@hospital.gob.ni"
                :class="inputClass(errors.identifier)"
                :aria-invalid="Boolean(errors.identifier)"
                :aria-describedby="errors.identifier ? 'identifier-error' : undefined"
              />
              <p v-if="errors.identifier" id="identifier-error" class="mt-1.5 text-xs text-rose-400">
                {{ errors.identifier }}
              </p>
            </div>

            <div>
              <div class="flex items-center justify-between">
                <label for="password" class="block text-sm font-medium text-neutral-200">Contraseña</label>
                <span class="text-[11px] text-neutral-500">Mínimo 8 caracteres</span>
              </div>
              <div class="relative">
                <input
                  id="password"
                  v-model="password"
                  v-bind="passwordAttrs"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="••••••••"
                  style="padding-right: 2.75rem"
                  :class="inputClass(errors.password)"
                  :aria-invalid="Boolean(errors.password)"
                  :aria-describedby="errors.password ? 'password-error' : undefined"
                />
                <button
                  type="button"
                  class="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-neutral-500 transition hover:text-white"
                  :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  @click="showPassword = !showPassword"
                >
                  <IconEyeOffOutline v-if="showPassword" class="h-4 w-4" />
                  <IconEyeOutline v-else class="h-4 w-4" />
                </button>
              </div>
              <p v-if="errors.password" id="password-error" class="mt-1.5 text-xs text-rose-400">
                {{ errors.password }}
              </p>
            </div>

            <button
              type="submit"
              :disabled="isSubmitting"
              class="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6A5ACD] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#7c6dd8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ isSubmitting ? 'Ingresando…' : 'Ingresar' }}
              <IconArrowRight v-if="!isSubmitting" class="h-4 w-4" />
            </button>
          </form>

          <p class="mt-6 text-center text-sm text-neutral-400">
            ¿No tienes cuenta?
            <RouterLink to="/registro" class="font-semibold text-[#B8A7FF] transition-colors hover:text-white">
              Crear una cuenta
            </RouterLink>
          </p>

          <p class="mt-3 text-center text-sm text-neutral-400">
            <RouterLink to="/" class="font-medium text-[#B8A7FF] transition-colors hover:text-white">
              Volver al inicio
            </RouterLink>
          </p>
        </div>
      </section>
    </div>
  </main>
</template>
