<template>
  <div class="login-container">
    <div class="login-box">
      <div class="login-title">
        <el-icon class="title-icon"><OfficeBuilding /></el-icon>
        <h2>芜湖市定点医疗机构信息填报系统</h2>
      </div>

      <el-form
          ref="formRef"
          :model="loginForm"
          :rules="loginRules"
          class="login-form"
          size="large"
          @keyup.enter="handleLogin"
      >
        <el-form-item prop="medicalCode">
          <el-input
              v-model="loginForm.medicalCode"
              prefix-icon="User"
              placeholder="请输入医保编码"
              clearable
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
              v-model="loginForm.password"
              type="password"
              prefix-icon="Lock"
              placeholder="请输入密码"
              show-password
          />
        </el-form-item>

        <el-form-item>
          <el-checkbox v-model="rememberMe">记住我</el-checkbox>
        </el-form-item>

        <el-form-item>
          <el-button
              type="primary"
              class="login-button"
              :loading="loading"
              @click="handleLogin"
          >
            登 录
          </el-button>
        </el-form-item>
      </el-form>
    </div>
    <div class="login-footer">
      技术支持：A7S Studio
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { login } from '@/api/api.js';
import { OfficeBuilding, User, Lock } from '@element-plus/icons-vue';

const router = useRouter();
const formRef = ref(null);

// ✅ 核心修复：将 username 改为 medicalCode
const loginForm = reactive({
  medicalCode: '',
  password: ''
});

const loginRules = {
  medicalCode: [{ required: true, message: '请输入医保编码', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
};

const loading = ref(false);
const rememberMe = ref(false);

// ✅ 优化：处理登录逻辑
const handleLogin = async () => {
  if (!formRef.value) return;
  await formRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true;
      try {
        const response = await login(loginForm.medicalCode, loginForm.password);

        ElMessage.success('登录成功！');

        // 登录成功后，处理“记住我”
        if (rememberMe.value) {
          localStorage.setItem('medicalCode', loginForm.medicalCode);
          localStorage.setItem('password', loginForm.password); // 注意：实际生产环境不建议明文存密码
          localStorage.setItem('rememberMe', 'true');
        } else {
          localStorage.removeItem('medicalCode');
          localStorage.removeItem('password');
          localStorage.removeItem('rememberMe');
        }

        // 保存当前登录用户
        localStorage.setItem('username', loginForm.medicalCode);

        // 路由分流
        const role = response.role;
        if (role === 'APPROVER_L1' || role === 'APPROVER_L2' || role === 'ADMIN') {
          router.push('/audit');
        } else {
          router.push('/dashboard');
        }

      } catch (error) {
        // 后端返回的错误信息通常在 error.response.data 中
        const errorMsg = error.response?.data || '账号或密码错误';
        ElMessage.error(errorMsg);
      } finally {
        loading.value = false;
      }
    }
  });
};

// ✅ 新增功能：页面加载时，检查是否需要回填“记住我”的账号密码
onMounted(() => {
  if (localStorage.getItem('rememberMe') === 'true') {
    rememberMe.value = true;
    loginForm.medicalCode = localStorage.getItem('medicalCode') || '';
    loginForm.password = localStorage.getItem('password') || '';
  }
});
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  /* 使用更现代的渐变背景 */
  background: linear-gradient(135deg, #e0f2ff 0%, #f5f7fa 100%);
  position: relative;
}

.login-box {
  width: 420px;
  padding: 40px;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
  border: 1px solid #e4e7ed;
}

.login-title {
  text-align: center;
  margin-bottom: 30px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
}
.title-icon {
  font-size: 48px;
  color: #409eff;
}
.login-title h2 {
  color: #303133;
  font-size: 24px;
  margin: 0;
}

.login-form {
  margin-top: 20px;
}

.login-button {
  width: 100%;
  height: 40px;
  font-size: 16px;
}

.login-footer {
  position: absolute;
  bottom: 20px;
  color: #a0a0a0;
  font-size: 12px;
}
</style>