import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '../../shared/ui/button'
import { Dialog } from '../../shared/ui/overlays'
import { SkeletonRows } from '../../shared/ui/feedback'
import { RequestProblem } from '../session/session-problem'
import type { GroupAgent, promptPreviewQuery } from './groups-api'

const detailLabels = { 1: '简洁', 2: '均衡', 3: '详细' } as const

function profileValues(agent: GroupAgent) {
  const preferences = agent.preferences
  const responseDetail = preferences.responseDetail
  return [
    { label: '账号状态', value: agent.isEnabled ? '已启用' : '已停用' },
    { label: '模型', value: preferences.model ?? '宿主默认' },
    { label: '推理强度', value: preferences.reasoningEffort ?? '宿主默认' },
    { label: '首选语言', value: preferences.preferredLanguage ?? '未设置' },
    {
      label: '回复详略',
      value: responseDetail ? detailLabels[responseDetail] : '未设置',
    },
    { label: '工作风格', value: preferences.workingStyle ?? '未设置' },
  ]
}

type PreviewQuery = ReturnType<typeof promptPreviewQuery>

export function AgentProfileDetails({
  agent,
  description,
  previewQuery,
}: {
  agent: GroupAgent
  description: string
  previewQuery: PreviewQuery
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <dl className="oc-agent-profile">
        {profileValues(agent).map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
      {agent.isEnabled && (
        <Button
          variant="quiet"
          onClick={() => {
            setOpen(true)
          }}
        >
          预览提示词
        </Button>
      )}
      <Dialog
        open={open}
        onClose={() => {
          setOpen(false)
        }}
        title={agent.name + ' · 提示词预览'}
        description={description}
        closeLabel="关闭提示词预览"
      >
        {open && <PromptPreview options={previewQuery} />}
      </Dialog>
    </>
  )
}

function PromptPreview({ options }: { options: PreviewQuery }) {
  const preview = useQuery(options)
  if (preview.isPending)
    return <SkeletonRows label="正在生成提示词…" rows={5} />
  if (preview.isError)
    return <RequestProblem error={preview.error} title="无法生成提示词" />
  return (
    <div className="oc-prompt-preview">
      <p>{preview.data.length.toLocaleString()} 字符</p>
      <pre>{preview.data}</pre>
    </div>
  )
}
