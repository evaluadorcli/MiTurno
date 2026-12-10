import { defineComponent } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from '@/features/auth/composables/useAuth'
import { defaultPortalForRole } from '@/features/auth/portal'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    guestOnly?: boolean
    roles?: string[]
    section?: string
  }
}

const RoutePlaceholder = defineComponent({
  name: 'RoutePlaceholder',
  render: () => null,
})

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: () => import('@/components/layout/PublicLayout.vue'),
      children: [
        {
          path: '',
          name: 'home',
          component: () => import('@/views/HomeView.vue'),
        },
      ],
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/registro',
      name: 'register',
      component: () => import('@/views/RegisterView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/portal/paciente',
      component: () => import('@/components/layout/PatientPortalLayout.vue'),
      meta: { requiresAuth: true, roles: ['PATIENT'] },
      children: [
        {
          path: '',
          name: 'patient-dashboard',
          component: RoutePlaceholder,
          meta: { section: 'dashboard' },
        },
        {
          path: 'citas',
          name: 'patient-appointments',
          component: RoutePlaceholder,
          meta: { section: 'appointments' },
        },
        {
          path: 'citas/nueva',
          name: 'patient-book-appointment',
          component: RoutePlaceholder,
          meta: { section: 'book-appointment' },
        },
        {
          path: 'historial',
          name: 'patient-history',
          component: RoutePlaceholder,
          meta: { section: 'history' },
        },
        {
          path: 'perfil',
          name: 'patient-profile',
          component: RoutePlaceholder,
          meta: { section: 'profile' },
        },
        {
          path: 'configuracion',
          name: 'patient-settings',
          component: RoutePlaceholder,
          meta: { section: 'settings' },
        },
      ],
    },
    {
      path: '/portal/clinica',
      component: () => import('@/components/layout/ClinicPortalLayout.vue'),
      meta: {
        requiresAuth: true,
        roles: ['INSTITUTION_ADMIN', 'RECEPTIONIST', 'DOCTOR'],
      },
      children: [
        {
          path: '',
          name: 'clinic-dashboard',
          component: RoutePlaceholder,
          meta: { section: 'dashboard' },
        },
        {
          path: 'agenda',
          name: 'clinic-agenda',
          component: RoutePlaceholder,
          meta: { section: 'agenda' },
        },
        {
          path: 'citas',
          name: 'clinic-appointments',
          component: RoutePlaceholder,
          meta: { section: 'appointments' },
        },
        {
          path: 'pacientes',
          name: 'clinic-patients',
          component: RoutePlaceholder,
          meta: { section: 'patients' },
        },
        {
          path: 'sala-espera',
          name: 'clinic-waiting-room',
          component: RoutePlaceholder,
          meta: { section: 'waiting-room' },
        },
        {
          path: 'personal',
          name: 'clinic-staff',
          component: RoutePlaceholder,
          meta: { section: 'staff' },
        },
        {
          path: 'reportes',
          name: 'clinic-reports',
          component: RoutePlaceholder,
          meta: { section: 'reports' },
        },
        {
          path: 'configuracion',
          name: 'clinic-settings',
          component: RoutePlaceholder,
          meta: { section: 'settings' },
        },
      ],
    },
    {
      path: '/portal/admin',
      name: 'admin-portal',
      component: () => import('@/components/layout/AdminPortalLayout.vue'),
      meta: { requiresAuth: true, roles: ['SUPER_ADMIN'] },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to) => {
  const auth = useAuth()
  const role = auth.user.value?.role ?? null

  if (to.meta.requiresAuth && !auth.isAuthenticated.value) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.meta.guestOnly && auth.isAuthenticated.value) {
    return defaultPortalForRole(role)
  }

  const requiredRoles = to.meta.roles
  if (requiredRoles?.length) {
    const isSuperAdmin = role === 'SUPER_ADMIN'
    const allowed = role
      ? requiredRoles.includes(role) ||
        (isSuperAdmin && !requiredRoles.includes('SUPER_ADMIN'))
      : false

    if (!allowed) {
      return defaultPortalForRole(role)
    }
  }

  return true
})

export default router
