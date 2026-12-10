<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import { useAuth } from '@/features/auth/composables/useAuth'
import { defaultPortalForRole } from '@/features/auth/portal'
import { ApiError } from '@/services/http'

const router = useRouter()
const route = useRoute()
const auth = useAuth()

const serverError = ref('')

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
  <main class="min-h-screen bg-gray-950 text-white flex items-center justify-center px-4 py-12">
    <div class="w-full max-w-md">
      <RouterLink to="/" class="flex items-center justify-center space-x-3 mb-8">
        <img src="@/assets/logoMI.png" alt="MiTurno" class="h-10 w-auto" />
        <span class="text-2xl font-extrabold tracking-tight">MiTurno</span>
      </RouterLink>

      <section class="bg-white text-gray-800 rounded-2xl shadow-2xl p-8">
        <header class="mb-6">
          <h1 class="text-2xl font-bold text-gray-900">Iniciar sesión</h1>
          <p class="text-sm text-gray-500 mt-1">
            Accede como paciente, clínica o administrador con la cuenta asignada.
          </p>
        </header>

        <form class="space-y-5" novalidate @submit="onSubmit">
          <div>
            <label for="identifier" class="block text-sm font-medium text-gray-700">
              Usuario o correo
            </label>
            <input
              id="identifier"
              v-model="identifier"
              v-bind="identifierAttrs"
              type="text"
              autocomplete="username"
              class="mt-1.5 w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              placeholder="usuario@hospital.gob.ni"
            />
            <p v-if="errors.identifier" class="mt-1.5 text-sm text-red-600">
              {{ errors.identifier }}
            </p>
          </div>

          <div>
            <label for="password" class="block text-sm font-medium text-gray-700">
              Contraseña
            </label>
            <input
              id="password"
              v-model="password"
              v-bind="passwordAttrs"
              type="password"
              autocomplete="current-password"
              class="mt-1.5 w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              placeholder="••••••••"
            />
            <p v-if="errors.password" class="mt-1.5 text-sm text-red-600">
              {{ errors.password }}
            </p>
          </div>

          <p
            v-if="serverError"
            class="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700"
            role="alert"
          >
            {{ serverError }}
          </p>

          <button
            type="submit"
            :disabled="isSubmitting"
            class="w-full inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
          >
            {{ isSubmitting ? 'Ingresando…' : 'Ingresar' }}
          </button>
        </form>

        <p class="mt-6 text-center text-sm text-gray-500">
          ¿No tienes cuenta?
          <RouterLink to="/registro" class="font-semibold text-emerald-700 hover:text-emerald-800">
            Crear una cuenta
          </RouterLink>
        </p>

        <p class="mt-3 text-center text-sm text-gray-500">
          <RouterLink to="/" class="font-medium text-emerald-700 hover:text-emerald-800">
            Volver al inicio
          </RouterLink>
        </p>
      </section>
    </div>
  </main>
</template>
