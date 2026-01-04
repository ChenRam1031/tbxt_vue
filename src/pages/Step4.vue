<template>
  <div class="step-container">
    <el-card class="step-card">
      <div class="step-header"><h2>第四步：提交确认</h2></div>

      <div class="step-content" style="text-align: center;">

        <!-- 1. 顶部进度条 (所有人可见) -->
        <div style="margin: 30px 0;">
          <el-steps :active="activeStep" finish-status="success" align-center>
            <el-step title="填报中" description="填写数据"></el-step>
            <el-step title="待审批" description="等待1级审批"></el-step>
            <el-step title="已完成" description="流程结束"></el-step>
          </el-steps>

          <!-- 被退回时的红色提示 -->
          <div v-if="status === 3" style="margin-top: 20px; color: #F56C6C; background: #fef0f0; padding: 10px; border-radius: 4px;">
            <i class="el-icon-warning"></i> <strong>被退回原因：</strong> {{ opinion || '无详细原因' }}
          </div>
        </div>

        <!-- 2. 操作区域：根据角色和状态动态显示 -->
        <div class="action-area" style="margin-top: 40px;">

          <!-- 场景 A：我是填报人 (SUBMITTER) 或 管理员 -->
          <div v-if="checkRole(['SUBMITTER', 'ADMIN'])">
            <!-- 只有在【填报中】或【已退回】状态下，才能提交 -->
            <div v-if="status === 0 || status === 3">
              <p style="color: #606266; margin-bottom: 20px;">请确认所有信息填写无误，点击下方按钮提交审核。</p>
              <el-button type="primary" size="large" icon="el-icon-s-promotion" @click="doSubmit">
                📤 发送给1级审批人
              </el-button>
            </div>
            <!-- 状态展示 -->
            <div v-else-if="status === 1">
              <el-alert title="您的申请正在审核中，请耐心等待" type="info" :closable="false" show-icon center></el-alert>
            </div>
            <div v-else-if="status === 2">
              <el-alert title="恭喜！您的填报已审批通过" type="success" :closable="false" show-icon center></el-alert>
            </div>
          </div>

          <!-- 场景 B：我是1级审批人 (APPROVER_L1) 或 管理员 -->
          <div v-if="checkRole(['APPROVER_L1', 'ADMIN'])" style="margin-top: 30px;">
            <!-- 只有在【待审批】状态下，才显示审批按钮 -->
            <div v-if="status === 1" class="audit-panel">
              <el-divider content-position="center">审批操作区</el-divider>
              <div style="background: #fdf6ec; padding: 20px; border-radius: 8px;">
                <p>当前操作对象：<strong>{{ medicalCode }}</strong></p>

                <div style="display: flex; justify-content: center; gap: 20px; margin-top: 20px;">
                  <!-- 同意 -->
                  <el-button type="success" icon="el-icon-check" @click="doAudit(1)">同意 (结束流程)</el-button>

                  <!-- 退回 -->
                  <div style="display: flex;">
                    <el-input v-model="rejectReason" placeholder="请输入退回意见" style="width: 250px; margin-right: 10px;"></el-input>
                    <el-button type="danger" icon="el-icon-close" @click="doAudit(0)">退回</el-button>
                  </div>
                </div>
              </div>
            </div>
            <!-- 如果我是审批人，但状态不是待审批 -->
            <div v-else-if="checkRole(['APPROVER_L1']) && status !== 1">
              <el-alert title="当前没有需要您审批的任务" type="info" center :closable="false"></el-alert>
            </div>
          </div>

          <!-- 场景 C：我是2级审批人 (只读) -->
          <div v-if="checkRole(['APPROVER_L2'])">
            <el-alert title="您当前仅有浏览权限" type="info" center show-icon :closable="false"></el-alert>
          </div>

        </div>

      </div>
    </el-card>
  </div>
</template>

<script>
import { getInfo } from '@/api/api.js'
import requestUtil from '../utils/requestutil'

export default {
  data() {
    return {
      status: 0,       // 0:填报中, 1:待审批, 2:已通过, 3:已退回
      opinion: '',     // 审批意见
      rejectReason: '',
      medicalCode: localStorage.getItem('username'),
      myRole: 'SUBMITTER' // 默认为填报人，加载后会被覆盖
    }
  },
  computed: {
    // 动态计算步骤条进度
    activeStep() {
      if (this.status === 0 || this.status === 3) return 0; // 填报/退回
      if (this.status === 1) return 1; // 待审批
      if (this.status === 2) return 3; // 完成
      return 0;
    }
  },
  mounted() {
    this.refresh();
  },
  methods: {
    // 刷新数据
    refresh() {
      if(!this.medicalCode) return;

      getInfo(this.medicalCode).then(res => {
        this.status = res.status || 0;
        this.opinion = res.auditOpinion;
        this.myRole = res.role || 'SUBMITTER';

        console.log(`Step4加载: 用户=${this.medicalCode}, 角色=${this.myRole}, 状态=${this.status}`);
      });
    },

    // 权限检查辅助函数
    checkRole(allowedRoles) {
      return allowedRoles.includes(this.myRole);
    },

    // 填报人提交
    doSubmit() {
      requestUtil.post(`/hospital/submit?medicalCode=${this.medicalCode}`)
          .then(() => {
            this.$message.success('已提交给审批人');
            this.refresh();
          })
          .catch(err => console.error(err));
    },

    // 审批人操作
    doAudit(action) {
      if (action === 0 && !this.rejectReason) {
        return this.$message.warning('退回操作必须填写意见');
      }
      const opinionParam = action === 0 ? this.rejectReason : '';
      const url = `/hospital/audit?medicalCode=${this.medicalCode}&action=${action}&opinion=${opinionParam}`;

      requestUtil.post(url)
          .then(() => {
            this.$message.success(action === 1 ? '审批通过' : '已退回');
            this.refresh();
          })
          .catch(err => console.error(err));
    }
  }
}
</script>

<style scoped>
.step-container { padding: 20px; }
.step-card { max-width: 1000px; margin: 0 auto; min-height: 500px; }
.audit-panel { margin-top: 20px; }
</style>