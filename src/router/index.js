import { createRouter, createWebHistory } from 'vue-router'
import Login from '../pages/login.vue'
import Step1 from '../pages/Step1.vue'
import Step2 from '../pages/Step2.vue'
import Step3 from '../pages/Step3.vue'
import StepFour from '../pages/Step4.vue'
import AuditPanel from '../pages/AuditPanel.vue'
import Dashboard from '../pages/Dashboard.vue'

const routes = [
  {
    path: '/',
    name: 'Login',
    component: Login
  },
  {
    path: '/step1',
    name: 'Step1',
    component: Step1
  },
  {
    path: '/step2',
    name: 'Step2',
    component: Step2
  },
  {
    path: '/step3',
    name: 'Step3',
    component: Step3
  },
  {
    path: '/step4',
    name: 'StepFour',
    component: StepFour
  },
    {
        path: '/dashboard',
        name: 'Dashboard',
        component: Dashboard
    },
    {
        path: '/audit',
        name: 'AuditPanel',
        component: AuditPanel
    }



]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
