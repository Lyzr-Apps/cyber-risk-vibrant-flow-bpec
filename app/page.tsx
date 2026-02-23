'use client'

import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  RiShieldCheckLine, RiDashboardLine, RiFileAddLine, RiHistoryLine,
  RiSettings4Line, RiAlertLine, RiUploadCloud2Line, RiFileTextLine,
  RiArrowLeftLine, RiDownloadLine, RiSearchLine, RiFilterLine,
  RiCloseLine, RiCheckLine, RiMenuLine, RiBarChartBoxLine,
  RiShieldLine, RiFileSearchLine, RiBookOpenLine, RiBugLine,
  RiArrowRightSLine, RiArrowDownSLine, RiDeleteBinLine, RiAddLine,
  RiLoader4Line, RiEyeLine, RiTimeLine, RiInformationLine,
  RiArrowUpLine, RiArrowDownLine, RiStarLine, RiErrorWarningLine,
  RiCheckboxCircleLine, RiFileChartLine
} from 'react-icons/ri'

// ─── CONSTANTS ───────────────────────────────────────────────────────────────

const AGENT_IDS = {
  RISK_COORDINATOR: '699c32debccc12b233f58986',
  TECHNICAL_SCAN: '699c32b24cf62e98cbb061d0',
  INDUSTRY_BENCHMARK: '699c32b24087cbffb92b3a12',
  DOC_REVIEW: '699c32c69fc7af0f8a502ea7',
}

const AGENTS_INFO = [
  { id: AGENT_IDS.RISK_COORDINATOR, name: 'Risk Assessment Coordinator', purpose: 'Orchestrates all sub-agents and produces the final report with PDF export' },
  { id: AGENT_IDS.TECHNICAL_SCAN, name: 'Technical Scan Analyzer', purpose: 'Analyzes technical vulnerability scans and attack surfaces' },
  { id: AGENT_IDS.INDUSTRY_BENCHMARK, name: 'Industry Benchmark Agent', purpose: 'Benchmarks against industry standards and compliance frameworks' },
  { id: AGENT_IDS.DOC_REVIEW, name: 'Documentation Review Agent', purpose: 'Reviews security policies and governance documentation' },
]

const INDUSTRY_OPTIONS = [
  'Healthcare', 'Financial Services', 'Technology', 'Manufacturing',
  'Retail', 'Education', 'Government', 'Energy', 'Telecommunications', 'Other'
]

const FRAMEWORK_OPTIONS = [
  'NIST CSF', 'CIS Controls', 'ISO 27001', 'SOC 2', 'HIPAA', 'PCI DSS'
]

// ─── TYPES ───────────────────────────────────────────────────────────────────

interface CategoryScore {
  score: number
  confidence: string
  summary: string
}

interface HiddenVulnerability {
  title: string
  description: string
  severity: string
  likelihood: string
  affected_dimensions: string
  potential_claim_impact: string
}

interface RemediationRecommendation {
  priority: number
  title: string
  description: string
  category: string
  estimated_risk_reduction: string
  effort_level: string
  timeline: string
}

interface AssessmentResult {
  overall_risk_score: number
  confidence_interval: string
  risk_rating: string
  executive_summary: string
  category_scores: {
    technical: CategoryScore
    benchmark: CategoryScore
    documentation: CategoryScore
  }
  hidden_vulnerabilities: HiddenVulnerability[]
  remediation_recommendations: RemediationRecommendation[]
  risk_trend_indicator: string
  underwriter_notes: string
}

interface ArtifactFile {
  file_url: string
  name?: string
  format_type?: string
}

interface StoredAssessment {
  id: string
  organizationName: string
  industry: string
  employeeCount: string
  date: string
  result: AssessmentResult
  moduleOutputs?: { artifact_files?: ArtifactFile[] }
  riskRating: string
  riskScore: number
}

type ScreenType = 'dashboard' | 'input' | 'results'

// ─── SAMPLE DATA ─────────────────────────────────────────────────────────────

const SAMPLE_ASSESSMENT: StoredAssessment = {
  id: 'sample-001',
  organizationName: 'Acme Financial Corp',
  industry: 'Financial Services',
  employeeCount: '2500',
  date: '2025-02-20T14:30:00Z',
  riskRating: 'High',
  riskScore: 72,
  result: {
    overall_risk_score: 72,
    confidence_interval: '68-76',
    risk_rating: 'High',
    executive_summary: 'Acme Financial Corp presents a **High Risk** profile with significant gaps in technical security controls and documentation governance. The organization demonstrates moderate compliance with industry benchmarks but has critical vulnerabilities in network segmentation and endpoint protection that could lead to substantial insurance claims. Immediate remediation of critical findings is recommended before underwriting approval.\n\nKey concerns include outdated firewall configurations, lack of zero-trust architecture implementation, and several policy documents that have not been reviewed in over 18 months. The technical scan revealed 12 critical vulnerabilities, including unpatched systems exposed to known exploits.',
    category_scores: {
      technical: { score: 68, confidence: 'High', summary: 'Multiple critical vulnerabilities detected across web applications and network infrastructure. Endpoint detection and response coverage is incomplete at 78% of assets. Several unpatched systems with known CVEs identified.' },
      benchmark: { score: 71, confidence: 'Medium', summary: 'Moderate alignment with NIST CSF and SOC 2 frameworks. Significant gaps in Identity Management and Supply Chain Risk Management categories. CIS Controls implementation at Level 1 maturity for most areas.' },
      documentation: { score: 76, confidence: 'High', summary: 'Core security policies exist but several are outdated. Incident response plan was last updated 14 months ago. Business continuity and disaster recovery procedures lack recent testing documentation.' },
    },
    hidden_vulnerabilities: [
      { title: 'Shadow IT Cloud Services', description: 'Discovery scan identified 23 unauthorized SaaS applications in use across departments, bypassing security controls and data governance policies.', severity: 'Critical', likelihood: 'High', affected_dimensions: 'Technical, Documentation', potential_claim_impact: 'Data breach through unmonitored cloud services could result in $2M-5M claim exposure' },
      { title: 'Third-Party API Key Exposure', description: 'Static analysis revealed hardcoded API keys in 4 internal repositories with access to payment processing and customer data systems.', severity: 'Critical', likelihood: 'Medium', affected_dimensions: 'Technical', potential_claim_impact: 'Unauthorized access via exposed credentials could trigger PCI DSS violations and $1M-3M in remediation costs' },
      { title: 'Incomplete MFA Rollout', description: 'Multi-factor authentication is only enforced for 62% of privileged accounts. Legacy systems and VPN access lack MFA requirements.', severity: 'High', likelihood: 'High', affected_dimensions: 'Technical, Benchmark', potential_claim_impact: 'Account compromise through single-factor auth could lead to ransomware deployment, estimated $500K-2M impact' },
      { title: 'Stale Service Accounts', description: '17 service accounts with elevated privileges have not been rotated in over 12 months. 3 accounts belong to former employees.', severity: 'High', likelihood: 'Medium', affected_dimensions: 'Technical, Documentation', potential_claim_impact: 'Insider threat vector with potential for data exfiltration, $300K-1M exposure' },
    ],
    remediation_recommendations: [
      { priority: 1, title: 'Patch Critical CVEs Immediately', description: 'Deploy patches for the 12 critical CVEs identified in the technical scan, focusing on internet-facing systems first. Implement emergency change management procedures for rapid deployment.', category: 'Technical', estimated_risk_reduction: '15-20%', effort_level: 'Medium', timeline: '1-2 weeks' },
      { priority: 2, title: 'Complete MFA Deployment', description: 'Extend multi-factor authentication to all privileged accounts, VPN access, and remote desktop connections. Deploy hardware tokens for high-risk accounts.', category: 'Technical', estimated_risk_reduction: '10-15%', effort_level: 'Medium', timeline: '2-4 weeks' },
      { priority: 3, title: 'Shadow IT Remediation Program', description: 'Implement CASB solution to discover and control unauthorized cloud services. Create an approved SaaS catalog and migration plan for existing shadow IT usage.', category: 'Technical', estimated_risk_reduction: '8-12%', effort_level: 'High', timeline: '1-3 months' },
      { priority: 4, title: 'Service Account Audit and Rotation', description: 'Immediately disable accounts belonging to former employees. Implement automated credential rotation for all service accounts with 90-day maximum lifespan.', category: 'Technical', estimated_risk_reduction: '5-8%', effort_level: 'Low', timeline: '1-2 weeks' },
      { priority: 5, title: 'Update Security Policy Documentation', description: 'Review and update all security policies, with priority on incident response plan, data classification policy, and acceptable use policy. Implement annual review cadence.', category: 'Documentation', estimated_risk_reduction: '5-7%', effort_level: 'Medium', timeline: '2-4 weeks' },
    ],
    risk_trend_indicator: 'Increasing',
    underwriter_notes: 'This organization presents elevated risk primarily due to incomplete technical controls and aging documentation. The financial services industry vertical adds regulatory compliance requirements that are not fully met. Recommend conditional approval with mandatory remediation milestones at 30, 60, and 90 days. Premium adjustment of +15-25% above baseline is warranted given the current risk profile. Reassessment should be scheduled at the 90-day mark to evaluate remediation progress before finalizing terms.',
  },
  moduleOutputs: { artifact_files: [{ file_url: 'https://example.com/report.pdf' }] },
}

const SAMPLE_ASSESSMENTS: StoredAssessment[] = [
  SAMPLE_ASSESSMENT,
  {
    id: 'sample-002',
    organizationName: 'TechStart Labs',
    industry: 'Technology',
    employeeCount: '150',
    date: '2025-02-18T09:15:00Z',
    riskRating: 'Medium',
    riskScore: 48,
    result: { ...SAMPLE_ASSESSMENT.result, overall_risk_score: 48, risk_rating: 'Medium', risk_trend_indicator: 'Stable', category_scores: { technical: { score: 45, confidence: 'High', summary: 'Good baseline security posture with modern cloud-native architecture.' }, benchmark: { score: 52, confidence: 'Medium', summary: 'Adequate SOC 2 Type I compliance. Working toward Type II.' }, documentation: { score: 47, confidence: 'Medium', summary: 'Policies in place but lacking formal review cycles.' } } },
    riskScore: 48,
    riskRating: 'Medium',
    moduleOutputs: undefined,
  },
  {
    id: 'sample-003',
    organizationName: 'MedSecure Health',
    industry: 'Healthcare',
    employeeCount: '5000',
    date: '2025-02-15T16:45:00Z',
    riskRating: 'Critical',
    riskScore: 85,
    result: { ...SAMPLE_ASSESSMENT.result, overall_risk_score: 85, risk_rating: 'Critical', risk_trend_indicator: 'Increasing', category_scores: { technical: { score: 82, confidence: 'High', summary: 'Legacy medical device systems with unpatched vulnerabilities. HIPAA compliance gaps.' }, benchmark: { score: 88, confidence: 'High', summary: 'Significant gaps in HIPAA, NIST CSF, and HITRUST frameworks.' }, documentation: { score: 79, confidence: 'Medium', summary: 'Critical policies missing including PHI handling and breach notification procedures.' } } },
    riskScore: 85,
    riskRating: 'Critical',
    moduleOutputs: undefined,
  },
]

// ─── HELPER FUNCTIONS ────────────────────────────────────────────────────────

function getRiskColor(score: number): string {
  if (score <= 30) return 'hsl(92, 28%, 60%)'
  if (score <= 60) return 'hsl(40, 60%, 50%)'
  if (score <= 80) return 'hsl(14, 51%, 60%)'
  return 'hsl(354, 42%, 45%)'
}

function getRiskBadgeClasses(rating: string): string {
  const r = (rating ?? '').toLowerCase()
  if (r === 'low') return 'bg-[hsl(92,28%,60%)] text-black'
  if (r === 'medium') return 'bg-[hsl(40,60%,50%)] text-black'
  if (r === 'high') return 'bg-[hsl(14,51%,60%)] text-white'
  if (r === 'critical') return 'bg-[hsl(354,42%,45%)] text-white'
  return 'bg-muted text-muted-foreground'
}

function getSeverityBadgeClasses(severity: string): string {
  const s = (severity ?? '').toLowerCase()
  if (s === 'critical') return 'bg-[hsl(354,42%,45%)] text-white'
  if (s === 'high') return 'bg-[hsl(14,51%,60%)] text-white'
  if (s === 'medium') return 'bg-[hsl(40,60%,50%)] text-black'
  if (s === 'low') return 'bg-[hsl(92,28%,60%)] text-black'
  if (s === 'informational') return 'bg-[hsl(213,32%,60%)] text-white'
  return 'bg-muted text-muted-foreground'
}

function getEffortBadgeClasses(effort: string): string {
  const e = (effort ?? '').toLowerCase()
  if (e === 'low') return 'bg-[hsl(92,28%,60%)]/20 text-[hsl(92,28%,60%)] border border-[hsl(92,28%,60%)]/30'
  if (e === 'medium') return 'bg-[hsl(40,60%,50%)]/20 text-[hsl(40,60%,50%)] border border-[hsl(40,60%,50%)]/30'
  if (e === 'high') return 'bg-[hsl(14,51%,60%)]/20 text-[hsl(14,51%,60%)] border border-[hsl(14,51%,60%)]/30'
  return 'bg-muted text-muted-foreground'
}

function getTrendIcon(trend: string) {
  const t = (trend ?? '').toLowerCase()
  if (t === 'increasing' || t === 'worsening') return <RiArrowUpLine className="h-4 w-4 text-[hsl(354,42%,45%)]" />
  if (t === 'decreasing' || t === 'improving') return <RiArrowDownLine className="h-4 w-4 text-[hsl(92,28%,60%)]" />
  return <RiArrowRightSLine className="h-4 w-4 text-[hsl(40,60%,50%)]" />
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return dateStr ?? ''
  }
}

function generateId(): string {
  return 'assess-' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36)
}

// ─── MARKDOWN RENDERER ──────────────────────────────────────────────────────

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ─── RISK GAUGE COMPONENT ───────────────────────────────────────────────────

function RiskGauge({ score, size = 180 }: { score: number; size?: number }) {
  const safeScore = typeof score === 'number' ? Math.max(0, Math.min(100, score)) : 0
  const radius = (size - 20) / 2
  const circumference = Math.PI * radius
  const offset = circumference - (safeScore / 100) * circumference
  const color = getRiskColor(safeScore)

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size / 2 + 30 }}>
      <svg width={size} height={size / 2 + 10} viewBox={`0 0 ${size} ${size / 2 + 10}`}>
        <path
          d={`M 10 ${size / 2} A ${radius} ${radius} 0 0 1 ${size - 10} ${size / 2}`}
          fill="none"
          stroke="hsl(220, 16%, 22%)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d={`M 10 ${size / 2} A ${radius} ${radius} 0 0 1 ${size - 10} ${size / 2}`}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-1000"
        />
      </svg>
      <div className="absolute bottom-0 text-center">
        <span className="text-4xl font-bold" style={{ color }}>{safeScore}</span>
        <span className="text-sm text-muted-foreground ml-1">/100</span>
      </div>
    </div>
  )
}

// ─── CATEGORY SCORE CARD ────────────────────────────────────────────────────

function CategoryScoreCard({ title, icon, score, confidence, summary }: {
  title: string; icon: React.ReactNode; score: number; confidence: string; summary: string
}) {
  const safeScore = typeof score === 'number' ? score : 0
  const color = getRiskColor(safeScore)
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {icon}
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
          </div>
          <Badge variant="outline" className="text-xs">{confidence ?? 'N/A'} Confidence</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4 mb-3">
          <div className="text-3xl font-bold" style={{ color }}>{safeScore}</div>
          <div className="flex-1">
            <Progress value={safeScore} className="h-2" />
          </div>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">{summary ?? ''}</p>
      </CardContent>
    </Card>
  )
}

// ─── FILE DROP ZONE ─────────────────────────────────────────────────────────

function FileDropZone({ label, description, files, onDrop, onRemove, accept }: {
  label: string; description: string; files: File[]; onDrop: (files: File[]) => void; onRemove: (index: number) => void; accept?: string
}) {
  const [isDragOver, setIsDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const droppedFiles = Array.from(e.dataTransfer.files)
    onDrop(droppedFiles)
  }, [onDrop])

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      onDrop(Array.from(e.target.files))
    }
  }, [onDrop])

  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">{label}</Label>
      <div
        className={cn(
          'border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all duration-200',
          isDragOver ? 'border-accent bg-accent/10' : 'border-border hover:border-accent/50 hover:bg-secondary/30'
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input ref={inputRef} type="file" multiple className="hidden" onChange={handleFileInput} accept={accept} />
        <RiUploadCloud2Line className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{description}</p>
        <p className="text-xs text-muted-foreground mt-1">Drag and drop or click to browse</p>
      </div>
      {files.length > 0 && (
        <div className="space-y-1 mt-2">
          {files.map((file, i) => (
            <div key={`${file.name}-${i}`} className="flex items-center justify-between bg-secondary/50 rounded-md px-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <RiFileTextLine className="h-4 w-4 text-accent flex-shrink-0" />
                <span className="text-xs truncate">{file.name}</span>
                <span className="text-xs text-muted-foreground flex-shrink-0">({(file.size / 1024).toFixed(1)} KB)</span>
              </div>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 flex-shrink-0" onClick={(e) => { e.stopPropagation(); onRemove(i) }}>
                <RiCloseLine className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── LOADING OVERLAY ────────────────────────────────────────────────────────

function LoadingOverlay({ step }: { step: string }) {
  const steps = [
    { key: 'scan', label: 'Scanning technical vulnerabilities...', icon: <RiBugLine className="h-5 w-5" /> },
    { key: 'bench', label: 'Benchmarking against industry standards...', icon: <RiBarChartBoxLine className="h-5 w-5" /> },
    { key: 'doc', label: 'Reviewing security documentation...', icon: <RiBookOpenLine className="h-5 w-5" /> },
  ]

  const currentIdx = step === 'scan' ? 0 : step === 'bench' ? 1 : step === 'doc' ? 2 : 0

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
      <Card className="w-full max-w-md bg-card border-border shadow-2xl">
        <CardContent className="pt-8 pb-8">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent/20 mb-4">
              <RiShieldCheckLine className="h-8 w-8 text-accent animate-pulse" />
            </div>
            <h3 className="text-lg font-semibold">Analyzing Cyber Posture</h3>
            <p className="text-sm text-muted-foreground mt-1">This may take a few minutes...</p>
          </div>
          <div className="space-y-4">
            {steps.map((s, i) => (
              <div key={s.key} className={cn('flex items-center gap-3 p-3 rounded-lg transition-all duration-300', i < currentIdx ? 'bg-[hsl(92,28%,60%)]/10' : i === currentIdx ? 'bg-accent/10' : 'opacity-40')}>
                <div className={cn('flex-shrink-0', i < currentIdx ? 'text-[hsl(92,28%,60%)]' : i === currentIdx ? 'text-accent' : 'text-muted-foreground')}>
                  {i < currentIdx ? <RiCheckboxCircleLine className="h-5 w-5" /> : i === currentIdx ? <RiLoader4Line className="h-5 w-5 animate-spin" /> : s.icon}
                </div>
                <span className="text-sm">{s.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-6">
            <Progress value={(currentIdx + 1) * 33} className="h-1.5" />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── AGENT STATUS PANEL ─────────────────────────────────────────────────────

function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Agent Status</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {AGENTS_INFO.map((agent) => (
          <div key={agent.id} className="flex items-center gap-2">
            <div className={cn('w-2 h-2 rounded-full flex-shrink-0', activeAgentId === agent.id ? 'bg-[hsl(92,28%,60%)] animate-pulse' : 'bg-muted-foreground/30')} />
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">{agent.name}</p>
              <p className="text-xs text-muted-foreground truncate">{agent.purpose}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

// ─── ERROR BOUNDARY ─────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── MAIN PAGE ──────────────────────────────────────────────────────────────

export default function Page() {
  // Screen state
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [showSampleData, setShowSampleData] = useState(false)

  // Assessment state
  const [assessments, setAssessments] = useState<StoredAssessment[]>([])
  const [currentAssessment, setCurrentAssessment] = useState<StoredAssessment | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState('scan')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Form state
  const [companyName, setCompanyName] = useState('')
  const [employeeCount, setEmployeeCount] = useState('')
  const [industry, setIndustry] = useState('')
  const [techStack, setTechStack] = useState('')
  const [scanFiles, setScanFiles] = useState<File[]>([])
  const [docFiles, setDocFiles] = useState<File[]>([])
  const [selectedFrameworks, setSelectedFrameworks] = useState<string[]>([])

  // Dashboard filters
  const [searchQuery, setSearchQuery] = useState('')
  const [riskFilter, setRiskFilter] = useState<string>('all')

  // Derive displayed assessments
  const displayedAssessments = useMemo(() => {
    const source = showSampleData ? [...SAMPLE_ASSESSMENTS, ...assessments] : assessments
    return source.filter((a) => {
      const matchesSearch = !searchQuery || (a.organizationName ?? '').toLowerCase().includes(searchQuery.toLowerCase())
      const matchesFilter = riskFilter === 'all' || (a.riskRating ?? '').toLowerCase() === riskFilter.toLowerCase()
      return matchesSearch && matchesFilter
    })
  }, [assessments, showSampleData, searchQuery, riskFilter])

  // Stats
  const stats = useMemo(() => {
    const source = showSampleData ? [...SAMPLE_ASSESSMENTS, ...assessments] : assessments
    const total = source.length
    const avgScore = total > 0 ? Math.round(source.reduce((sum, a) => sum + (a.riskScore ?? 0), 0) / total) : 0
    const criticalCount = source.filter((a) => (a.riskRating ?? '').toLowerCase() === 'critical').length
    return { total, avgScore, criticalCount }
  }, [assessments, showSampleData])

  // Form validation
  const isFormValid = useMemo(() => {
    return companyName.trim().length > 0 && scanFiles.length > 0 && selectedFrameworks.length > 0
  }, [companyName, scanFiles, selectedFrameworks])

  // Toggle framework
  const toggleFramework = useCallback((fw: string) => {
    setSelectedFrameworks((prev) =>
      prev.includes(fw) ? prev.filter((f) => f !== fw) : [...prev, fw]
    )
  }, [])

  // Reset form
  const resetForm = useCallback(() => {
    setCompanyName('')
    setEmployeeCount('')
    setIndustry('')
    setTechStack('')
    setScanFiles([])
    setDocFiles([])
    setSelectedFrameworks([])
    setErrorMessage(null)
  }, [])

  // Run assessment
  const runAssessment = useCallback(async () => {
    if (!isFormValid) return

    setIsLoading(true)
    setErrorMessage(null)
    setLoadingStep('scan')
    setActiveAgentId(AGENT_IDS.RISK_COORDINATOR)

    try {
      // Upload scan files
      let scanAssetIds: string[] = []
      if (scanFiles.length > 0) {
        const scanUploadResult = await uploadFiles(scanFiles)
        scanAssetIds = Array.isArray(scanUploadResult?.asset_ids) ? scanUploadResult.asset_ids : []
      }

      setLoadingStep('bench')

      // Upload doc files
      let docAssetIds: string[] = []
      if (docFiles.length > 0) {
        const docUploadResult = await uploadFiles(docFiles)
        docAssetIds = Array.isArray(docUploadResult?.asset_ids) ? docUploadResult.asset_ids : []
      }

      setLoadingStep('doc')

      const allAssetIds = [...scanAssetIds, ...docAssetIds]

      // Call the manager agent
      const message = JSON.stringify({
        organization: {
          name: companyName,
          size: employeeCount,
          industry: industry,
          tech_stack: techStack,
        },
        scan_files: scanFiles.map((f) => f.name),
        documentation_files: docFiles.map((f) => f.name),
        benchmark_frameworks: selectedFrameworks,
        assessment_request: 'Perform comprehensive cyber insurance risk assessment',
      })

      const result = await callAIAgent(
        message,
        AGENT_IDS.RISK_COORDINATOR,
        allAssetIds.length > 0 ? { assets: allAssetIds } : undefined
      )

      if (result.success) {
        const data = result?.response?.result
        const assessmentResult: AssessmentResult = {
          overall_risk_score: data?.overall_risk_score ?? 0,
          confidence_interval: data?.confidence_interval ?? 'N/A',
          risk_rating: data?.risk_rating ?? 'Unknown',
          executive_summary: data?.executive_summary ?? '',
          category_scores: {
            technical: {
              score: data?.category_scores?.technical?.score ?? 0,
              confidence: data?.category_scores?.technical?.confidence ?? 'N/A',
              summary: data?.category_scores?.technical?.summary ?? '',
            },
            benchmark: {
              score: data?.category_scores?.benchmark?.score ?? 0,
              confidence: data?.category_scores?.benchmark?.confidence ?? 'N/A',
              summary: data?.category_scores?.benchmark?.summary ?? '',
            },
            documentation: {
              score: data?.category_scores?.documentation?.score ?? 0,
              confidence: data?.category_scores?.documentation?.confidence ?? 'N/A',
              summary: data?.category_scores?.documentation?.summary ?? '',
            },
          },
          hidden_vulnerabilities: Array.isArray(data?.hidden_vulnerabilities) ? data.hidden_vulnerabilities : [],
          remediation_recommendations: Array.isArray(data?.remediation_recommendations) ? data.remediation_recommendations : [],
          risk_trend_indicator: data?.risk_trend_indicator ?? 'Stable',
          underwriter_notes: data?.underwriter_notes ?? '',
        }

        const stored: StoredAssessment = {
          id: generateId(),
          organizationName: companyName,
          industry: industry || 'Not specified',
          employeeCount: employeeCount || 'Not specified',
          date: new Date().toISOString(),
          result: assessmentResult,
          moduleOutputs: result?.module_outputs ? { artifact_files: Array.isArray(result.module_outputs?.artifact_files) ? result.module_outputs.artifact_files : [] } : undefined,
          riskRating: assessmentResult.risk_rating,
          riskScore: assessmentResult.overall_risk_score,
        }

        setAssessments((prev) => [stored, ...prev])
        setCurrentAssessment(stored)
        resetForm()
        setCurrentScreen('results')
      } else {
        setErrorMessage(result?.error ?? 'Assessment failed. Please try again.')
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [isFormValid, scanFiles, docFiles, companyName, employeeCount, industry, techStack, selectedFrameworks, resetForm])

  // Export PDF
  const handleExportPDF = useCallback(() => {
    const files = currentAssessment?.moduleOutputs?.artifact_files
    if (Array.isArray(files) && files.length > 0 && files[0]?.file_url) {
      window.open(files[0].file_url, '_blank')
    }
  }, [currentAssessment])

  // View assessment
  const viewAssessment = useCallback((assessment: StoredAssessment) => {
    setCurrentAssessment(assessment)
    setCurrentScreen('results')
  }, [])

  // Navigation items
  const navItems = [
    { key: 'dashboard' as ScreenType, label: 'Dashboard', icon: <RiDashboardLine className="h-5 w-5" /> },
    { key: 'input' as ScreenType, label: 'New Assessment', icon: <RiFileAddLine className="h-5 w-5" /> },
  ]

  // ─── RENDER ─────────────────────────────────────────────────────────────

  return (
    <ErrorBoundary>
      <TooltipProvider>
        <div className="min-h-screen bg-background text-foreground flex">
          {/* Loading Overlay */}
          {isLoading && <LoadingOverlay step={loadingStep} />}

          {/* Sidebar */}
          <aside className={cn('fixed inset-y-0 left-0 z-40 flex flex-col bg-card border-r border-border transition-all duration-300', sidebarOpen ? 'w-60' : 'w-16')}>
            {/* Sidebar Header */}
            <div className="flex items-center gap-3 px-4 h-16 border-b border-border">
              <button onClick={() => setSidebarOpen((p) => !p)} className="p-1.5 rounded-md hover:bg-secondary transition-colors">
                <RiMenuLine className="h-5 w-5" />
              </button>
              {sidebarOpen && (
                <div className="flex items-center gap-2 min-w-0">
                  <RiShieldCheckLine className="h-6 w-6 text-accent flex-shrink-0" />
                  <span className="font-semibold text-sm truncate">CyberRisk Assessor</span>
                </div>
              )}
            </div>

            {/* Nav Items */}
            <nav className="flex-1 py-4 px-2 space-y-1">
              {navItems.map((item) => (
                <Tooltip key={item.key} delayDuration={0}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => setCurrentScreen(item.key)}
                      className={cn(
                        'flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm transition-all duration-200',
                        currentScreen === item.key ? 'bg-accent/20 text-accent' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                      )}
                    >
                      {item.icon}
                      {sidebarOpen && <span>{item.label}</span>}
                    </button>
                  </TooltipTrigger>
                  {!sidebarOpen && <TooltipContent side="right"><p>{item.label}</p></TooltipContent>}
                </Tooltip>
              ))}
            </nav>

            {/* Sample Data Toggle */}
            {sidebarOpen && (
              <div className="px-4 pb-4 space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
                  <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
                </div>
                <AgentStatusPanel activeAgentId={activeAgentId} />
              </div>
            )}
          </aside>

          {/* Main Content */}
          <main className={cn('flex-1 transition-all duration-300', sidebarOpen ? 'ml-60' : 'ml-16')}>
            {/* Top Header */}
            <header className="sticky top-0 z-30 h-16 bg-card/80 backdrop-blur-md border-b border-border flex items-center justify-between px-6">
              <div>
                <h1 className="text-lg font-semibold">
                  {currentScreen === 'dashboard' && 'Dashboard'}
                  {currentScreen === 'input' && 'New Assessment'}
                  {currentScreen === 'results' && 'Assessment Results'}
                </h1>
              </div>
              <div className="flex items-center gap-3">
                {!sidebarOpen && (
                  <div className="flex items-center gap-2">
                    <Label htmlFor="sample-toggle-top" className="text-xs text-muted-foreground">Sample Data</Label>
                    <Switch id="sample-toggle-top" checked={showSampleData} onCheckedChange={setShowSampleData} />
                  </div>
                )}
                {currentScreen === 'dashboard' && (
                  <Button onClick={() => { resetForm(); setCurrentScreen('input') }} className="bg-accent text-accent-foreground hover:bg-accent/90">
                    <RiAddLine className="h-4 w-4 mr-2" />
                    New Assessment
                  </Button>
                )}
                <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                  <RiShieldLine className="h-4 w-4 text-accent" />
                </div>
              </div>
            </header>

            {/* Content Area */}
            <div className="p-6">
              {/* ─── DASHBOARD SCREEN ─────────────────────────────────────────── */}
              {currentScreen === 'dashboard' && (
                <div className="space-y-6">
                  {/* Stats Row */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="bg-card border-border">
                      <CardContent className="pt-5 pb-5">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Assessments</p>
                            <p className="text-3xl font-bold mt-1">{stats.total}</p>
                          </div>
                          <div className="w-12 h-12 rounded-lg bg-accent/20 flex items-center justify-center">
                            <RiFileChartLine className="h-6 w-6 text-accent" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-border">
                      <CardContent className="pt-5 pb-5">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wider">Avg Risk Score</p>
                            <p className="text-3xl font-bold mt-1" style={{ color: getRiskColor(stats.avgScore) }}>{stats.avgScore}</p>
                          </div>
                          <div className="w-12 h-12 rounded-lg bg-accent/20 flex items-center justify-center">
                            <RiBarChartBoxLine className="h-6 w-6 text-accent" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-border">
                      <CardContent className="pt-5 pb-5">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wider">Critical Alerts</p>
                            <p className="text-3xl font-bold mt-1 text-[hsl(354,42%,45%)]">{stats.criticalCount}</p>
                          </div>
                          <div className="w-12 h-12 rounded-lg bg-[hsl(354,42%,45%)]/20 flex items-center justify-center">
                            <RiAlertLine className="h-6 w-6 text-[hsl(354,42%,45%)]" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Search and Filter */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search by organization name..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 bg-secondary border-border"
                      />
                    </div>
                    <Select value={riskFilter} onValueChange={setRiskFilter}>
                      <SelectTrigger className="w-full sm:w-48 bg-secondary border-border">
                        <div className="flex items-center gap-2">
                          <RiFilterLine className="h-4 w-4" />
                          <SelectValue placeholder="Filter by risk" />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Risk Levels</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Assessment Table */}
                  {displayedAssessments.length === 0 ? (
                    <Card className="bg-card border-border">
                      <CardContent className="py-16 text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary mb-4">
                          <RiShieldCheckLine className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-lg font-semibold mb-2">
                          {showSampleData ? 'No matching assessments' : 'Create Your First Assessment'}
                        </h3>
                        <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
                          {showSampleData
                            ? 'Try adjusting your search or filter criteria.'
                            : 'Start a comprehensive cyber insurance risk assessment to evaluate your organization\'s security posture and identify vulnerabilities.'}
                        </p>
                        {!showSampleData && (
                          <Button onClick={() => { resetForm(); setCurrentScreen('input') }} className="bg-accent text-accent-foreground hover:bg-accent/90">
                            <RiAddLine className="h-4 w-4 mr-2" />
                            New Assessment
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ) : (
                    <Card className="bg-card border-border overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-border">
                              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Organization</th>
                              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Industry</th>
                              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Date</th>
                              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Risk Score</th>
                              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Rating</th>
                              <th className="text-right text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {displayedAssessments.map((a) => (
                              <tr key={a.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors cursor-pointer" onClick={() => viewAssessment(a)}>
                                <td className="px-4 py-3">
                                  <span className="text-sm font-medium">{a.organizationName ?? 'Unknown'}</span>
                                </td>
                                <td className="px-4 py-3">
                                  <span className="text-sm text-muted-foreground">{a.industry ?? 'N/A'}</span>
                                </td>
                                <td className="px-4 py-3">
                                  <span className="text-sm text-muted-foreground">{formatDate(a.date ?? '')}</span>
                                </td>
                                <td className="px-4 py-3">
                                  <span className="text-sm font-semibold" style={{ color: getRiskColor(a.riskScore ?? 0) }}>{a.riskScore ?? 0}</span>
                                </td>
                                <td className="px-4 py-3">
                                  <Badge className={cn('text-xs', getRiskBadgeClasses(a.riskRating ?? ''))}>{a.riskRating ?? 'Unknown'}</Badge>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <Button variant="ghost" size="sm" className="text-accent hover:text-accent" onClick={(e) => { e.stopPropagation(); viewAssessment(a) }}>
                                    <RiEyeLine className="h-4 w-4 mr-1" />
                                    View
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  )}
                </div>
              )}

              {/* ─── ASSESSMENT INPUT SCREEN ──────────────────────────────────── */}
              {currentScreen === 'input' && (
                <div className="max-w-3xl mx-auto space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Button variant="ghost" size="sm" onClick={() => setCurrentScreen('dashboard')}>
                      <RiArrowLeftLine className="h-4 w-4 mr-1" />
                      Back
                    </Button>
                  </div>

                  {errorMessage && (
                    <Card className="bg-[hsl(354,42%,45%)]/10 border-[hsl(354,42%,45%)]/30">
                      <CardContent className="py-3 flex items-center gap-2">
                        <RiErrorWarningLine className="h-5 w-5 text-[hsl(354,42%,45%)] flex-shrink-0" />
                        <p className="text-sm text-[hsl(354,42%,45%)]">{errorMessage}</p>
                        <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setErrorMessage(null)}>
                          <RiCloseLine className="h-4 w-4" />
                        </Button>
                      </CardContent>
                    </Card>
                  )}

                  {/* Organization Details */}
                  <Card className="bg-card border-border">
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        <RiShieldLine className="h-5 w-5 text-accent" />
                        <CardTitle className="text-base">Organization Details</CardTitle>
                      </div>
                      <CardDescription>Provide information about the organization being assessed.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="company-name">Company Name <span className="text-[hsl(354,42%,45%)]">*</span></Label>
                          <Input
                            id="company-name"
                            placeholder="Enter company name"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            className="bg-secondary border-border"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="employee-count">Employee Count</Label>
                          <Input
                            id="employee-count"
                            type="number"
                            placeholder="e.g. 500"
                            value={employeeCount}
                            onChange={(e) => setEmployeeCount(e.target.value)}
                            className="bg-secondary border-border"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="industry">Industry Vertical</Label>
                        <Select value={industry} onValueChange={setIndustry}>
                          <SelectTrigger className="bg-secondary border-border">
                            <SelectValue placeholder="Select industry" />
                          </SelectTrigger>
                          <SelectContent>
                            {INDUSTRY_OPTIONS.map((opt) => (
                              <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="tech-stack">Technology Stack Summary</Label>
                        <Textarea
                          id="tech-stack"
                          placeholder="e.g. AWS cloud infrastructure, React frontend, Node.js microservices, PostgreSQL database, Kubernetes orchestration..."
                          value={techStack}
                          onChange={(e) => setTechStack(e.target.value)}
                          className="bg-secondary border-border min-h-[80px]"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Technical Scans */}
                  <Card className="bg-card border-border">
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        <RiBugLine className="h-5 w-5 text-accent" />
                        <CardTitle className="text-base">Technical Scan Reports</CardTitle>
                      </div>
                      <CardDescription>Upload vulnerability scan reports, penetration test results, or security audit findings. <span className="text-[hsl(354,42%,45%)]">*</span></CardDescription>
                    </CardHeader>
                    <CardContent>
                      <FileDropZone
                        label=""
                        description="Upload vulnerability scans, pentest reports (PDF, CSV, JSON, XML)"
                        files={scanFiles}
                        onDrop={(newFiles) => setScanFiles((prev) => [...prev, ...newFiles])}
                        onRemove={(i) => setScanFiles((prev) => prev.filter((_, idx) => idx !== i))}
                        accept=".pdf,.csv,.json,.xml,.txt,.html"
                      />
                    </CardContent>
                  </Card>

                  {/* Security Documentation */}
                  <Card className="bg-card border-border">
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        <RiBookOpenLine className="h-5 w-5 text-accent" />
                        <CardTitle className="text-base">Security Documentation</CardTitle>
                      </div>
                      <CardDescription>Upload security policies, procedures, and governance documents for review.</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <FileDropZone
                        label=""
                        description="Upload security policies, incident response plans, compliance docs (PDF, DOCX, TXT)"
                        files={docFiles}
                        onDrop={(newFiles) => setDocFiles((prev) => [...prev, ...newFiles])}
                        onRemove={(i) => setDocFiles((prev) => prev.filter((_, idx) => idx !== i))}
                        accept=".pdf,.docx,.doc,.txt,.md"
                      />
                    </CardContent>
                  </Card>

                  {/* Benchmark Frameworks */}
                  <Card className="bg-card border-border">
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        <RiBarChartBoxLine className="h-5 w-5 text-accent" />
                        <CardTitle className="text-base">Benchmark Frameworks</CardTitle>
                      </div>
                      <CardDescription>Select frameworks to benchmark against. <span className="text-[hsl(354,42%,45%)]">*</span></CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {FRAMEWORK_OPTIONS.map((fw) => {
                          const isSelected = selectedFrameworks.includes(fw)
                          return (
                            <button
                              key={fw}
                              onClick={() => toggleFramework(fw)}
                              className={cn(
                                'px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200 border',
                                isSelected
                                  ? 'bg-accent text-accent-foreground border-accent'
                                  : 'bg-secondary text-muted-foreground border-border hover:border-accent/50'
                              )}
                            >
                              {isSelected && <RiCheckLine className="h-3 w-3 inline mr-1" />}
                              {fw}
                            </button>
                          )
                        })}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Submit */}
                  <div className="sticky bottom-0 bg-background/80 backdrop-blur-md py-4 border-t border-border -mx-6 px-6">
                    <div className="max-w-3xl mx-auto flex items-center justify-between">
                      <div className="text-sm text-muted-foreground">
                        {!companyName.trim() && <span className="text-[hsl(354,42%,45%)]">Company name required. </span>}
                        {scanFiles.length === 0 && <span className="text-[hsl(354,42%,45%)]">At least one scan file required. </span>}
                        {selectedFrameworks.length === 0 && <span className="text-[hsl(354,42%,45%)]">Select at least one framework. </span>}
                        {isFormValid && <span className="text-[hsl(92,28%,60%)]">Ready to run assessment.</span>}
                      </div>
                      <Button
                        onClick={runAssessment}
                        disabled={!isFormValid || isLoading}
                        className="bg-accent text-accent-foreground hover:bg-accent/90 px-8"
                      >
                        {isLoading ? (
                          <>
                            <RiLoader4Line className="h-4 w-4 mr-2 animate-spin" />
                            Running...
                          </>
                        ) : (
                          <>
                            <RiShieldCheckLine className="h-4 w-4 mr-2" />
                            Run Assessment
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* ─── RESULTS SCREEN ──────────────────────────────────────────── */}
              {currentScreen === 'results' && currentAssessment && (
                <div className="space-y-6">
                  {/* Top Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Button variant="ghost" size="sm" onClick={() => setCurrentScreen('dashboard')}>
                        <RiArrowLeftLine className="h-4 w-4 mr-1" />
                        Dashboard
                      </Button>
                      <Separator orientation="vertical" className="h-6" />
                      <div>
                        <h2 className="text-lg font-semibold">{currentAssessment.organizationName ?? 'Assessment'}</h2>
                        <p className="text-xs text-muted-foreground">{currentAssessment.industry ?? ''} | {currentAssessment.employeeCount ?? ''} employees | {formatDate(currentAssessment.date ?? '')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {currentAssessment.moduleOutputs?.artifact_files && Array.isArray(currentAssessment.moduleOutputs.artifact_files) && currentAssessment.moduleOutputs.artifact_files.length > 0 && (
                        <Button onClick={handleExportPDF} variant="outline" className="border-accent text-accent hover:bg-accent/10">
                          <RiDownloadLine className="h-4 w-4 mr-2" />
                          Export PDF
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Risk Score Gauge */}
                  <Card className="bg-card border-border">
                    <CardContent className="pt-6 pb-6">
                      <div className="flex flex-col md:flex-row items-center gap-8">
                        <div className="flex flex-col items-center">
                          <RiskGauge score={currentAssessment.result?.overall_risk_score ?? 0} size={200} />
                          <div className="mt-2 flex items-center gap-2">
                            <Badge className={cn('text-sm px-3 py-1', getRiskBadgeClasses(currentAssessment.result?.risk_rating ?? ''))}>
                              {currentAssessment.result?.risk_rating ?? 'Unknown'} Risk
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">Confidence: {currentAssessment.result?.confidence_interval ?? 'N/A'}</p>
                        </div>
                        <Separator orientation="vertical" className="h-40 hidden md:block" />
                        <div className="flex-1 space-y-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Risk Trend:</span>
                            <div className="flex items-center gap-1">
                              {getTrendIcon(currentAssessment.result?.risk_trend_indicator ?? '')}
                              <span className="text-sm font-medium">{currentAssessment.result?.risk_trend_indicator ?? 'N/A'}</span>
                            </div>
                          </div>
                          <Separator />
                          <div>
                            <h3 className="text-sm font-semibold mb-2">Executive Summary</h3>
                            <ScrollArea className="max-h-48">
                              {renderMarkdown(currentAssessment.result?.executive_summary ?? '')}
                            </ScrollArea>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Category Scores */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <CategoryScoreCard
                      title="Technical Risk"
                      icon={<RiBugLine className="h-5 w-5 text-[hsl(213,32%,60%)]" />}
                      score={currentAssessment.result?.category_scores?.technical?.score ?? 0}
                      confidence={currentAssessment.result?.category_scores?.technical?.confidence ?? 'N/A'}
                      summary={currentAssessment.result?.category_scores?.technical?.summary ?? ''}
                    />
                    <CategoryScoreCard
                      title="Benchmark Gap"
                      icon={<RiBarChartBoxLine className="h-5 w-5 text-[hsl(193,43%,65%)]" />}
                      score={currentAssessment.result?.category_scores?.benchmark?.score ?? 0}
                      confidence={currentAssessment.result?.category_scores?.benchmark?.confidence ?? 'N/A'}
                      summary={currentAssessment.result?.category_scores?.benchmark?.summary ?? ''}
                    />
                    <CategoryScoreCard
                      title="Documentation Health"
                      icon={<RiBookOpenLine className="h-5 w-5 text-[hsl(92,28%,60%)]" />}
                      score={currentAssessment.result?.category_scores?.documentation?.score ?? 0}
                      confidence={currentAssessment.result?.category_scores?.documentation?.confidence ?? 'N/A'}
                      summary={currentAssessment.result?.category_scores?.documentation?.summary ?? ''}
                    />
                  </div>

                  {/* Tabs for detailed results */}
                  <Tabs defaultValue="vulnerabilities" className="space-y-4">
                    <TabsList className="bg-secondary border border-border">
                      <TabsTrigger value="vulnerabilities" className="data-[state=active]:bg-accent/20 data-[state=active]:text-accent">
                        <RiAlertLine className="h-4 w-4 mr-1" />
                        Vulnerabilities
                      </TabsTrigger>
                      <TabsTrigger value="remediation" className="data-[state=active]:bg-accent/20 data-[state=active]:text-accent">
                        <RiCheckboxCircleLine className="h-4 w-4 mr-1" />
                        Remediation
                      </TabsTrigger>
                      <TabsTrigger value="underwriter" className="data-[state=active]:bg-accent/20 data-[state=active]:text-accent">
                        <RiFileSearchLine className="h-4 w-4 mr-1" />
                        Underwriter
                      </TabsTrigger>
                    </TabsList>

                    {/* Hidden Vulnerabilities Tab */}
                    <TabsContent value="vulnerabilities">
                      <Card className="bg-card border-border">
                        <CardHeader>
                          <div className="flex items-center gap-2">
                            <RiAlertLine className="h-5 w-5 text-[hsl(354,42%,45%)]" />
                            <CardTitle className="text-base">Hidden Vulnerabilities</CardTitle>
                          </div>
                          <CardDescription>Cross-dimensional vulnerabilities identified during the assessment.</CardDescription>
                        </CardHeader>
                        <CardContent>
                          {Array.isArray(currentAssessment.result?.hidden_vulnerabilities) && currentAssessment.result.hidden_vulnerabilities.length > 0 ? (
                            <Accordion type="multiple" className="space-y-2">
                              {currentAssessment.result.hidden_vulnerabilities.map((vuln, i) => (
                                <AccordionItem key={`vuln-${i}`} value={`vuln-${i}`} className="border border-border rounded-lg px-4 bg-secondary/30">
                                  <AccordionTrigger className="hover:no-underline py-3">
                                    <div className="flex items-center gap-3 text-left">
                                      <Badge className={cn('text-xs flex-shrink-0', getSeverityBadgeClasses(vuln?.severity ?? ''))}>{vuln?.severity ?? 'Unknown'}</Badge>
                                      <span className="text-sm font-medium">{vuln?.title ?? 'Untitled'}</span>
                                    </div>
                                  </AccordionTrigger>
                                  <AccordionContent className="pb-4">
                                    <div className="space-y-3 pl-1">
                                      <p className="text-sm text-muted-foreground">{vuln?.description ?? ''}</p>
                                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <div className="bg-background/50 rounded-md p-3">
                                          <p className="text-xs text-muted-foreground mb-1">Likelihood</p>
                                          <p className="text-sm font-medium">{vuln?.likelihood ?? 'N/A'}</p>
                                        </div>
                                        <div className="bg-background/50 rounded-md p-3">
                                          <p className="text-xs text-muted-foreground mb-1">Affected Dimensions</p>
                                          <p className="text-sm font-medium">{vuln?.affected_dimensions ?? 'N/A'}</p>
                                        </div>
                                        <div className="bg-background/50 rounded-md p-3">
                                          <p className="text-xs text-muted-foreground mb-1">Potential Claim Impact</p>
                                          <p className="text-sm font-medium">{vuln?.potential_claim_impact ?? 'N/A'}</p>
                                        </div>
                                      </div>
                                    </div>
                                  </AccordionContent>
                                </AccordionItem>
                              ))}
                            </Accordion>
                          ) : (
                            <div className="text-center py-8 text-muted-foreground">
                              <RiCheckboxCircleLine className="h-8 w-8 mx-auto mb-2 text-[hsl(92,28%,60%)]" />
                              <p className="text-sm">No hidden vulnerabilities detected.</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>

                    {/* Remediation Tab */}
                    <TabsContent value="remediation">
                      <Card className="bg-card border-border">
                        <CardHeader>
                          <div className="flex items-center gap-2">
                            <RiCheckboxCircleLine className="h-5 w-5 text-accent" />
                            <CardTitle className="text-base">Remediation Recommendations</CardTitle>
                          </div>
                          <CardDescription>Prioritized actions to reduce risk, ordered by impact.</CardDescription>
                        </CardHeader>
                        <CardContent>
                          {Array.isArray(currentAssessment.result?.remediation_recommendations) && currentAssessment.result.remediation_recommendations.length > 0 ? (
                            <div className="space-y-3">
                              {currentAssessment.result.remediation_recommendations.map((rec, i) => (
                                <div key={`rec-${i}`} className="border border-border rounded-lg p-4 bg-secondary/20">
                                  <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                                      <span className="text-sm font-bold text-accent">{rec?.priority ?? i + 1}</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex flex-wrap items-center gap-2 mb-2">
                                        <h4 className="text-sm font-semibold">{rec?.title ?? 'Untitled'}</h4>
                                        <Badge variant="outline" className="text-xs">{rec?.category ?? 'General'}</Badge>
                                        <Badge className={cn('text-xs', getEffortBadgeClasses(rec?.effort_level ?? ''))}>{rec?.effort_level ?? 'N/A'} Effort</Badge>
                                      </div>
                                      <p className="text-sm text-muted-foreground mb-3">{rec?.description ?? ''}</p>
                                      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                                        <div className="flex items-center gap-1">
                                          <RiArrowDownLine className="h-3 w-3 text-[hsl(92,28%,60%)]" />
                                          <span>Risk Reduction: <span className="text-foreground font-medium">{rec?.estimated_risk_reduction ?? 'N/A'}</span></span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                          <RiTimeLine className="h-3 w-3 text-accent" />
                                          <span>Timeline: <span className="text-foreground font-medium">{rec?.timeline ?? 'N/A'}</span></span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-8 text-muted-foreground">
                              <RiInformationLine className="h-8 w-8 mx-auto mb-2" />
                              <p className="text-sm">No remediation recommendations available.</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>

                    {/* Underwriter Notes Tab */}
                    <TabsContent value="underwriter">
                      <Card className="bg-card border-border">
                        <CardHeader>
                          <div className="flex items-center gap-2">
                            <RiFileSearchLine className="h-5 w-5 text-accent" />
                            <CardTitle className="text-base">Underwriter Notes</CardTitle>
                          </div>
                          <CardDescription>Recommendations and notes for the underwriting team.</CardDescription>
                        </CardHeader>
                        <CardContent>
                          {currentAssessment.result?.underwriter_notes ? (
                            <div className="bg-secondary/30 rounded-lg p-4">
                              {renderMarkdown(currentAssessment.result.underwriter_notes)}
                            </div>
                          ) : (
                            <div className="text-center py-8 text-muted-foreground">
                              <RiInformationLine className="h-8 w-8 mx-auto mb-2" />
                              <p className="text-sm">No underwriter notes available.</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>
                </div>
              )}

              {/* Results screen with no assessment */}
              {currentScreen === 'results' && !currentAssessment && (
                <div className="text-center py-16">
                  <RiInformationLine className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No Assessment Selected</h3>
                  <p className="text-sm text-muted-foreground mb-4">Select an assessment from the dashboard to view results.</p>
                  <Button onClick={() => setCurrentScreen('dashboard')} variant="outline">
                    <RiArrowLeftLine className="h-4 w-4 mr-2" />
                    Go to Dashboard
                  </Button>
                </div>
              )}
            </div>
          </main>
        </div>
      </TooltipProvider>
    </ErrorBoundary>
  )
}
