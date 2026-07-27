import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { historicalDowntimeRecords } from '../data/historicalDowntime.js';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Bot,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Factory,
  FileText,
  Gauge,
  History,
  ListChecks,
  LockKeyhole,
  Pencil,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  Timer,
  Trash2,
  Users as UsersIcon,
  Wrench,
  X,
  Zap
} from 'lucide-react';

const productionLines = [
  ['Extruder 1', 'Running', '96.4%', 'Stable output across current run'],
  ['Dryer', 'Running', '91.8%', 'Temperature trending within tolerance'],
  ['Leepack 1', 'Attention', '84.7%', 'Intermittent film tracking checks'],
  ['Case Sealer', 'Running', '98.1%', 'No downtime reported this shift']
];

const recentEvents = [
  ['09:12', 'Leepack 1', 'Micro stop', 'Film alignment checked by packing operator'],
  ['08:46', 'Extruder 1', 'Planned', 'Knife inspection completed'],
  ['07:58', 'Dryer', 'Quality hold', 'Moisture verification in progress'],
  ['07:21', 'Mixer', 'Unplanned', 'Feed bridge cleared by maintenance']
];

const storageKeys = {
  downtimeRecords: 'afnz-downtime-records-v1'
};

const departmentOptions = ['Production', 'Packing', 'Treats', 'Meats'];
const machinesByDepartment = {
  Production: ['Extruder 1', 'Extruder 2', 'Dryer', 'Coater', 'Cooler', 'Hammermill', 'Surge Bin', 'Conveyors'],
  Packing: ['Leepack 1', 'Leepack 2', 'Multihead Weigher', 'Checkweigher', 'Metal Detector', 'Date Coder', 'Case Sealer'],
  Treats: ['Treat Dryer', 'Treat Cutter', 'Oven', 'Conveyor'],
  Meats: ['Grinder', 'Mixer', 'Pump', 'Chiller']
};
const productionLineOptions = ['Line 1 - Extrusion', 'Line 2 - Drying', 'Line 3 - Packing', 'Treats Line', 'Meats Prep'];
const shiftOptions = ['Shift A | 22:00 - 06:00', 'Shift B | 06:00 - 14:00', 'Shift C | 14:00 - 22:00'];
const responsibilityOptions = [
  'Operations',
  'Mechanical',
  'Electrical',
  'Instrumentation / Controls',
  'Quality',
  'Utilities',
  'Material / Supply',
  'Planned Changeover',
  'Cleaning',
  'Unknown / To Be Investigated'
];
const symptomOptions = [
  'Unusual noise',
  'Vibration',
  'Overheating',
  'Product blockage',
  'Product build-up',
  'Leakage',
  'Motor trip',
  'Electrical trip',
  'Sensor fault',
  'Incorrect temperature',
  'Low pressure',
  'High pressure',
  'Gate not opening',
  'Gate not closing',
  'Conveyor stopped',
  'Packaging jam',
  'Coding fault',
  'Utility failure',
  'Other'
];
const severityOptions = ['Low', 'Medium', 'High', 'Critical'];
const workflowStatuses = [
  'Draft',
  'Submitted for Supervisor Approval',
  'Returned for Clarification',
  'Engineering Investigation',
  'AI Analysis',
  'RCA In Progress',
  'RCA',
  'Closed'
];
const editableOperatorStatuses = ['Draft', 'Submitted for Supervisor Approval', 'Returned for Clarification'];
const activeWorkflowStatuses = [
  'Draft',
  'Submitted for Supervisor Approval',
  'Returned for Clarification',
  'Engineering Investigation',
  'AI Analysis',
  'RCA In Progress',
  'RCA',
];
const demoUsers = {
  operator: { name: 'Operator Demo', role: 'Operator' },
  supervisor: { name: 'Production Supervisor', role: 'Supervisor' },
  engineer: { name: 'Reliability Engineering', role: 'Engineering' },
  administrator: { name: 'AFNZ Administrator', role: 'Administrator' }
};

const demoDowntimeEvents = [
  {
    id: 'D-1001',
    department: 'Production',
    machine: 'Extruder 1',
    product: 'AFNZ Adult Chicken 10kg',
    initialResponsibilityCategory: 'Mechanical',
    minutes: 42,
    workflowStatus: 'Submitted for Supervisor Approval',
    aiGenerated: true,
    rcaRecommended: true,
    correctiveActionOpen: true,
    incompleteDetails: false,
    repeatFailure: true,
    confirmedCause: 'Worn drive coupling',
    correctiveAction: 'Replace coupling and inspect alignment'
  },
  {
    id: 'D-1002',
    department: 'Packing',
    machine: 'Leepack 1',
    product: 'AFNZ Puppy Beef 3kg',
    initialResponsibilityCategory: 'Operations',
    minutes: 18,
    workflowStatus: 'Returned for Clarification',
    aiGenerated: false,
    rcaRecommended: false,
    correctiveActionOpen: false,
    incompleteDetails: true,
    repeatFailure: true,
    confirmedCause: 'Film tracking setup',
    correctiveAction: 'Retrain changeover checks'
  },
  {
    id: 'D-1003',
    department: 'Production',
    machine: 'Dryer',
    product: 'AFNZ Adult Lamb 15kg',
    initialResponsibilityCategory: 'Electrical',
    minutes: 31,
    workflowStatus: 'Engineering Investigation',
    aiGenerated: true,
    rcaRecommended: true,
    correctiveActionOpen: true,
    incompleteDetails: false,
    repeatFailure: false,
    confirmedCause: 'Heater contactor fault',
    correctiveAction: 'Replace contactor and verify load'
  },
  {
    id: 'D-1004',
    department: 'Treats',
    machine: 'Treat Cutter',
    product: 'AFNZ Lamb Treats 500g',
    initialResponsibilityCategory: 'Quality',
    minutes: 26,
    workflowStatus: 'Corrective Actions',
    aiGenerated: true,
    rcaRecommended: false,
    correctiveActionOpen: true,
    incompleteDetails: false,
    repeatFailure: false,
    confirmedCause: 'Product size variation',
    correctiveAction: 'Adjust cutter clearance'
  },
  {
    id: 'D-1005',
    department: 'Meats',
    machine: 'Chiller',
    product: 'AFNZ Salmon Meal Base',
    initialResponsibilityCategory: 'Utilities',
    minutes: 55,
    workflowStatus: 'Corrective Actions',
    aiGenerated: false,
    rcaRecommended: true,
    correctiveActionOpen: false,
    incompleteDetails: false,
    repeatFailure: true,
    confirmedCause: 'Low chilled-water flow',
    correctiveAction: 'Clean strainer and monitor pressure'
  }
];

const historyDemoEvents = [
  {
    id: 'D-2001',
    date: '2026-07-13',
    department: 'Production',
    machine: 'Dryer',
    product: 'AFNZ Adult Chicken 10kg',
    plannedType: 'Unplanned',
    initialResponsibilityCategory: 'Instrumentation / Controls',
    minutes: 38,
    reporter: 'Maria Santos',
    assignedInvestigator: 'Ethan Clarke',
    workflowStatus: 'Engineering Investigation',
    aiStatus: 'Generated',
    rcaRequired: 'Yes',
    aiGenerated: true,
    rcaRecommended: true,
    correctiveActionOpen: true,
    incompleteDetails: false,
    repeatFailure: true,
    confirmedCause: 'Dryer discharge gate not fully closing',
    correctiveAction: 'Inspect gate actuator, position sensor, and interlock timing'
  },
  {
    id: 'D-2002',
    date: '2026-07-13',
    department: 'Production',
    machine: 'Extruder 1',
    product: 'AFNZ Adult Lamb 15kg',
    plannedType: 'Unplanned',
    initialResponsibilityCategory: 'Mechanical',
    minutes: 46,
    reporter: 'Noah Wilson',
    assignedInvestigator: 'Priya Nair',
    workflowStatus: 'Submitted for Supervisor Approval',
    aiStatus: 'Generated',
    rcaRequired: 'Yes',
    aiGenerated: true,
    rcaRecommended: true,
    correctiveActionOpen: true,
    incompleteDetails: false,
    repeatFailure: true,
    confirmedCause: 'Extruder overload during high-torque ramp-up',
    correctiveAction: 'Check screw load, gearbox condition, and feed consistency'
  },
  {
    id: 'D-2003',
    date: '2026-07-12',
    department: 'Meats',
    machine: 'Pump',
    product: 'AFNZ Salmon Meal Base',
    plannedType: 'Unplanned',
    initialResponsibilityCategory: 'Mechanical',
    minutes: 52,
    reporter: 'Hana Kim',
    assignedInvestigator: 'Liam Moore',
    workflowStatus: 'Corrective Actions',
    aiStatus: 'Generated',
    rcaRequired: 'Yes',
    aiGenerated: true,
    rcaRecommended: true,
    correctiveActionOpen: true,
    incompleteDetails: false,
    repeatFailure: false,
    confirmedCause: 'Meat pump seal failure',
    correctiveAction: 'Replace seal kit and inspect pump pressure trend'
  },
  {
    id: 'D-2004',
    date: '2026-07-12',
    department: 'Treats',
    machine: 'Oven',
    product: 'AFNZ Lamb Treats 500g',
    plannedType: 'Unplanned',
    initialResponsibilityCategory: 'Electrical',
    minutes: 33,
    reporter: 'Amelia Brown',
    assignedInvestigator: 'Oliver Grant',
    workflowStatus: 'Monitoring',
    aiStatus: 'Generated',
    rcaRequired: 'No',
    aiGenerated: true,
    rcaRecommended: false,
    correctiveActionOpen: false,
    incompleteDetails: false,
    repeatFailure: false,
    confirmedCause: 'Treat oven temperature control drift',
    correctiveAction: 'Verify heater relay, temperature probe, and calibration'
  },
  {
    id: 'D-2005',
    date: '2026-07-11',
    department: 'Packing',
    machine: 'Leepack 1',
    product: 'AFNZ Puppy Beef 3kg',
    plannedType: 'Unplanned',
    initialResponsibilityCategory: 'Operations',
    minutes: 21,
    reporter: 'James Lee',
    assignedInvestigator: 'Packing Lead',
    workflowStatus: 'Returned for Clarification',
    aiStatus: 'Not generated',
    rcaRequired: 'No',
    aiGenerated: false,
    rcaRecommended: false,
    correctiveActionOpen: false,
    incompleteDetails: true,
    repeatFailure: true,
    confirmedCause: 'Packing film jam at forming shoulder',
    correctiveAction: 'Confirm film path and changeover checklist'
  },
  {
    id: 'D-2006',
    date: '2026-07-11',
    department: 'Packing',
    machine: 'Date Coder',
    product: 'AFNZ Adult Chicken 3kg',
    plannedType: 'Unplanned',
    initialResponsibilityCategory: 'Instrumentation / Controls',
    minutes: 16,
    reporter: 'Oliver Grant',
    assignedInvestigator: 'Controls Team',
    workflowStatus: 'RCA',
    aiStatus: 'Generated',
    rcaRequired: 'No',
    aiGenerated: true,
    rcaRecommended: false,
    correctiveActionOpen: true,
    incompleteDetails: false,
    repeatFailure: false,
    confirmedCause: 'Date coder print-head fault',
    correctiveAction: 'Clean head and verify print sensor'
  },
  {
    id: 'D-2007',
    date: '2026-07-10',
    department: 'Packing',
    machine: 'Checkweigher',
    product: 'AFNZ Senior Lite 8kg',
    plannedType: 'Unplanned',
    initialResponsibilityCategory: 'Quality',
    minutes: 27,
    reporter: 'Priya Nair',
    assignedInvestigator: 'QA Engineering',
    workflowStatus: 'Closed',
    aiStatus: 'Generated',
    rcaRequired: 'No',
    aiGenerated: true,
    rcaRecommended: false,
    correctiveActionOpen: false,
    incompleteDetails: false,
    repeatFailure: true,
    confirmedCause: 'Checkweigher calibration fault',
    correctiveAction: 'Recalibrate and confirm reject validation'
  }
];

function fallbackValue(value, fallback = 'Not recorded in historical file') {
  return String(value ?? '').trim() || fallback;
}

function getReferenceYear(dateValue) {
  const dateText = String(dateValue || '');
  const match = dateText.match(/\d{4}/);
  return match ? match[0] : String(new Date().getFullYear());
}

function padSequence(value) {
  return String(value).padStart(4, '0');
}

function getDowntimeReference(record) {
  return record.downtimeReference || record.referenceNumber || record.eventNumber || record.id || 'Not available';
}

function normalizeWorkflowStatus(status) {
  const statusMap = {
    'Pending Supervisor Approval': 'Submitted for Supervisor Approval',
    'Submitted for Supervisor Review': 'Submitted for Supervisor Approval',
    'Returned for Correction': 'Returned for Clarification',
    'Supervisor Approved': 'Engineering Investigation',
    'Assigned to Engineering': 'Engineering Investigation',
    'Under Investigation': 'Engineering Investigation',
    'Root Cause Confirmed': 'RCA',
    'Corrective Action in Progress': 'RCA In Progress',
    'Corrective Actions': 'RCA In Progress',
    Monitoring: 'RCA In Progress',
    'Pending Closure': 'RCA In Progress'
  };
  return statusMap[status] || status || 'Draft';
}

function getStatusMeta(status) {
  const normalized = normalizeWorkflowStatus(status);
  const meta = {
    Draft: { label: 'Draft', tone: 'slate', waitingFor: 'Operator' },
    'Submitted for Supervisor Approval': { label: 'Pending Supervisor Approval', tone: 'amber', waitingFor: 'Production Supervisor' },
    'Returned for Clarification': { label: 'Returned for Clarification', tone: 'amber', waitingFor: 'Operator / Supervisor' },
    'Engineering Investigation': { label: 'Engineering Investigation', tone: 'teal', waitingFor: 'Engineering' },
    'AI Analysis': { label: 'AI Analysis', tone: 'teal', waitingFor: 'Engineering' },
    'RCA In Progress': { label: 'RCA In Progress', tone: 'amber', waitingFor: 'Engineering / Reliability' },
    RCA: { label: 'RCA', tone: 'red', waitingFor: 'Engineering / Reliability' },
    Closed: { label: 'Closed', tone: 'green', waitingFor: 'Record locked' },
    'Historical Record': { label: 'Historical Record', tone: 'slate', waitingFor: 'Read-only' }
  };
  return meta[normalized] || meta.Draft;
}

function getNextReference(prefix, dateValue) {
  const year = getReferenceYear(dateValue);
  const demoReferences = historyDemoEvents.map((record, index) => ({
    downtimeReference: `AFNZ-DT-${getReferenceYear(record.date)}-${padSequence(index + 1)}`
  }));
  const records = [...demoReferences, ...readStoredArray(storageKeys.downtimeRecords, [])];
  const matcher = new RegExp(`^${prefix}-${year}-(\\d{4})$`);
  const highest = records.reduce((max, record) => {
    const match = String(record.downtimeReference || '').match(matcher);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `${prefix}-${year}-${padSequence(highest + 1)}`;
}

function createAuditEntry(action, details = {}) {
  return {
    id: `audit-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    action,
    editedBy: details.editedBy || demoUsers.operator.name,
    userRole: details.userRole || demoUsers.operator.role,
    dateTime: details.dateTime || new Date().toLocaleString(),
    field: details.field || '',
    previousValue: details.previousValue ?? '',
    newValue: details.newValue ?? '',
    reason: details.reason || '',
    notes: details.notes || ''
  };
}

function updateStoredDowntimeRecord(reference, updater) {
  const records = readStoredArray(storageKeys.downtimeRecords, []);
  writeStoredArray(
    storageKeys.downtimeRecords,
    records.map((record) => (getDowntimeReference(record) === reference ? updater(record) : record))
  );
}

function normalizeHistoricalRecord(record, index) {
  const flags = [];
  const minutes = Number(record.durationMinutes);
  const year = getReferenceYear(record.date);

  if (!record.date) flags.push('Missing date');
  if (!record.description) flags.push('Missing downtime description');
  if (!record.startTime || !record.endTime) flags.push('Invalid time');
  if (String(record.durationMinutes).includes('#REF!')) flags.push('Formula errors such as #REF!');
  if (!Number.isNaN(minutes) && minutes < 0) flags.push('Negative duration');

  return {
    id: fallbackValue(record.id, `HIST-${record.sourceRow || 'Unknown'}`),
    downtimeReference: `AFNZ-HDT-${year}-${padSequence(index + 1)}`,
    investigationReference: `AFNZ-INV-${year}-${padSequence(index + 1)}`,
    rcaReference: `AFNZ-RCA-${year}-${padSequence(index + 1)}`,
    date: fallbackValue(record.date, 'Not available'),
    department: fallbackValue(record.department, 'Not available'),
    machine: fallbackValue(record.machine, 'Unassigned'),
    product: fallbackValue(record.product, 'Not recorded in historical file'),
    plannedType: fallbackValue(record.downtimeType, 'Not recorded in historical file'),
    initialResponsibilityCategory: fallbackValue(record.subcategory || record.category, 'Not recorded in historical file'),
    minutes: Number.isNaN(minutes) ? 0 : minutes,
    reporter: 'Imported from Excel',
    assignedInvestigator: 'Unassigned',
    workflowStatus: 'Historical Record',
    aiStatus: 'Not available',
    rcaRequired: record.withRCA === 'Y' ? 'Yes' : record.withRCA === 'N' ? 'No' : 'Not available',
    source: 'Historical Record',
    sourceSheet: fallbackValue(record.sourceSheet, 'Not available'),
    validationFlags: flags.length ? flags : ['Historical import exception applied'],
    confirmedCause: fallbackValue(record.cause),
    correctiveAction: fallbackValue(record.correctiveAction, 'Not available'),
    description: fallbackValue(record.description),
    personsInvolved: fallbackValue(record.personsInvolved, 'Not recorded in historical file'),
    changeHistory: [
      createAuditEntry('Historical record imported', {
        editedBy: 'System Import',
        userRole: 'System',
        notes: 'Imported from AFNZ Operations Report 2026 workbook.'
      })
    ]
  };
}

function normalizeApplicationRecord(record) {
  const workflowStatus = normalizeWorkflowStatus(record.workflowStatus);
  return {
    ...record,
    downtimeReference: getDowntimeReference(record),
    investigationReference: record.investigationReference || `AFNZ-INV-${getReferenceYear(record.startDateTime)}-${String(getDowntimeReference(record)).slice(-4)}`,
    rcaReference: record.rcaReference || `AFNZ-RCA-${getReferenceYear(record.startDateTime)}-${String(getDowntimeReference(record)).slice(-4)}`,
    date: record.startDateTime?.slice(0, 10) || 'Not available',
    product: record.productSku || 'Not recorded in application entry',
    minutes: record.downtimeMinutes ?? 0,
    reporter: record.reporterName || 'Not recorded in application entry',
    assignedInvestigator: record.assignedInvestigator || 'Unassigned',
    workflowStatus,
    source: 'Application Entry',
    aiStatus: record.aiStatus || 'Not generated',
    rcaRequired: record.rcaRequired || 'Not available',
    confirmedCause: record.confirmedCause || 'Not available',
    correctiveAction: record.correctiveAction || 'Not available',
    validationFlags: [],
    changeHistory: record.changeHistory || [
      createAuditEntry('Record creation', {
        editedBy: record.reporterName || demoUsers.operator.name,
        userRole: 'Operator',
        dateTime: record.submittedAt || new Date().toLocaleString(),
        notes: `Record created with status ${workflowStatus || 'Draft'}.`
      })
    ]
  };
}

const importedHistoricalEvents = historicalDowntimeRecords.map(normalizeHistoricalRecord);

function getCombinedWorkQueueEvents() {
  return [
    ...historyDemoEvents.map((record, index) => ({
      ...record,
      workflowStatus: normalizeWorkflowStatus(record.workflowStatus),
      downtimeReference: `AFNZ-DT-${getReferenceYear(record.date)}-${padSequence(index + 1)}`,
      investigationReference: `AFNZ-INV-${getReferenceYear(record.date)}-${padSequence(index + 1)}`,
      rcaReference: `AFNZ-RCA-${getReferenceYear(record.date)}-${padSequence(index + 1)}`,
      source: 'Application Entry',
      validationFlags: [],
      changeHistory: [
        createAuditEntry('Record creation', {
          editedBy: record.reporter,
          userRole: 'Operator',
          dateTime: `${record.date} 08:00`,
          notes: 'Demo downtime record created.'
        }),
        createAuditEntry('Status change', {
          editedBy: 'Workflow Engine',
          userRole: 'System',
          dateTime: `${record.date} 08:05`,
          field: 'workflowStatus',
          previousValue: 'Draft',
          newValue: normalizeWorkflowStatus(record.workflowStatus)
        })
      ],
      supervisorChanges: record.supervisorChanges || []
    })),
    ...readStoredArray(storageKeys.downtimeRecords, []).map(normalizeApplicationRecord),
    ...importedHistoricalEvents
  ];
}

function workQueuePriority(event) {
  if (event.source === 'Historical Record' || event.workflowStatus === 'Historical Record') return 3;
  if (activeWorkflowStatuses.includes(event.workflowStatus)) return 1;
  return 2;
}

function getEventTimestamp(event) {
  const dateText = event.startDateTime || event.date || '';
  const parsed = new Date(dateText).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function sortWorkQueueEvents(events, sortMode) {
  const priorityRank = { Critical: 4, High: 3, Medium: 2, Normal: 2, Low: 1 };
  return [...events].sort((a, b) => {
    if (sortMode === 'Oldest first') return getEventTimestamp(a) - getEventTimestamp(b);
    if (sortMode === 'Longest duration') return (b.minutes || 0) - (a.minutes || 0);
    if (sortMode === 'Highest priority') return (priorityRank[b.severity || b.priority] || 0) - (priorityRank[a.severity || a.priority] || 0);
    if (sortMode === 'Status') return String(a.workflowStatus).localeCompare(String(b.workflowStatus));
    if (sortMode === 'Department') return String(a.department).localeCompare(String(b.department));
    if (sortMode === 'Machine') return String(a.machine).localeCompare(String(b.machine));

    const priorityDifference = workQueuePriority(a) - workQueuePriority(b);
    if (priorityDifference !== 0 && sortMode !== 'Newest first') return priorityDifference;
    return getEventTimestamp(b) - getEventTimestamp(a);
  });
}

function canEditDowntimeRecord(record, user = demoUsers.operator) {
  if (record.source === 'Historical Record' || record.workflowStatus === 'Historical Record') {
    return user.role === 'Administrator';
  }
  const status = normalizeWorkflowStatus(record.workflowStatus);
  if (status === 'Closed') return false;
  if (editableOperatorStatuses.includes(status)) {
    return user.role === 'Administrator' || user.role === 'Supervisor' || record.reporterName === user.name || record.reporter === user.name || user.role === 'Operator';
  }
  if (['Engineering Investigation', 'AI Analysis', 'RCA In Progress', 'RCA'].includes(status)) {
    return user.role === 'Engineering' || user.role === 'Administrator';
  }
  return false;
}


const initialDowntimeForm = {
  reporterName: '',
  department: 'Production',
  machine: 'Extruder 1',
  productionLine: 'Line 1 - Extrusion',
  productSku: '',
  batchNumber: '',
  shift: 'Shift B | 06:00 - 14:00',
  plannedType: 'Unplanned',
  initialResponsibilityCategory: 'Unknown / To Be Investigated',
  startDateTime: '',
  endDateTime: '',
  ongoing: false,
  whatHappened: '',
  whatWasObserved: '',
  symptoms: [],
  otherSymptoms: '',
  alarmCode: '',
  machineStatusBeforeFailure: '',
  immediateActionTaken: '',
  resultAfterImmediateAction: '',
  personsInvolved: [''],
  productionImpact: '',
  attachments: [],
  additionalComments: '',
  severity: 'Medium',
  workflowStatus: 'Draft'
};

const machineProfiles = [
  {
    slug: 'dryer',
    name: 'Dryer',
    department: 'Production',
    currentStatus: 'Under review',
    healthScore: 68,
    totalDowntimeMonth: 7.4,
    failures: 6,
    mttr: '42 min',
    mtbf: '31 hr',
    repeatFailureCount: 3,
    openInvestigations: 2,
    openCorrectiveActions: 2,
    overdueCorrectiveActions: 1,
    highRiskFmeaItems: 2,
    healthReasons: ['Repeated gate closure faults within 30 days', 'High total downtime hours this month', 'Open corrective action overdue'],
    recurringFlags: ['Same failure mode', 'Same component', 'Same alarm code', 'Failures repeated within 30 days', 'Failures repeated within 90 days'],
    downtimeHistory: [
      ['2026-07-13', 'AFNZ-DT-2026-0001', '38 min', 'Instrumentation / Controls', 'Dryer discharge gate not fully closing', 'Gate actuator and sensor check assigned', 'Engineering Investigation'],
      ['2026-07-04', 'AFNZ-DT-2026-0008', '44 min', 'Mechanical', 'Gate linkage binding', 'Cleaned and lubricated linkage', 'Closed']
    ],
    repairs: [
      ['2026-07-04', 'Cleaned dryer gate linkage', 'Ethan Clarke', 'None', 'Temporary', 'Gate cycled successfully', 'AFNZ-DT-2026-0008', 'AFNZ-INV-2026-0008'],
      ['2026-06-22', 'Adjusted gate sensor bracket', 'Controls Team', 'Sensor bracket', 'Permanent', 'Position confirmed over 20 cycles', 'AFNZ-DT-2026-0009', 'AFNZ-INV-2026-0009']
    ],
    investigations: ['AFNZ-INV-2026-0001: Gate actuator response delay', 'AFNZ-INV-2026-0008: Linkage binding recurrence'],
    fmea: ['High risk: discharge gate fails closed', 'Medium risk: moisture probe drift'],
    trends: ['Downtime frequency rising over last 30 days', 'MTBF decreased from 44 hr to 31 hr']
  },
  {
    slug: 'extruder-1',
    name: 'Extruder 1',
    department: 'Production',
    currentStatus: 'Running',
    healthScore: 72,
    totalDowntimeMonth: 6.1,
    failures: 5,
    mttr: '39 min',
    mtbf: '36 hr',
    repeatFailureCount: 2,
    openInvestigations: 1,
    openCorrectiveActions: 2,
    overdueCorrectiveActions: 0,
    highRiskFmeaItems: 2,
    healthReasons: ['Overload repeated within 90 days', 'Open corrective actions for drive inspection'],
    recurringFlags: ['Same failure mode', 'Same repair repeated', 'Failures repeated within 90 days'],
    downtimeHistory: [
      ['2026-07-13', 'AFNZ-DT-2026-0002', '46 min', 'Mechanical', 'Extruder overload during high-torque ramp-up', 'Gearbox and feed checks assigned', 'Submitted for Supervisor Approval']
    ],
    repairs: [['2026-07-02', 'Inspected gearbox coupling', 'Maintenance', 'None', 'Temporary', 'Noise reduced after alignment check', 'AFNZ-DT-2026-0010', 'AFNZ-INV-2026-0010']],
    investigations: ['AFNZ-INV-2026-0002: Overload during feed ramp-up'],
    fmea: ['High risk: drive overload', 'Medium risk: feed bridging'],
    trends: ['Overload alarms clustered around startup', 'Repeat events on high-fat SKU runs']
  },
  {
    slug: 'pump',
    name: 'Pump',
    department: 'Meats',
    currentStatus: 'Running',
    healthScore: 74,
    totalDowntimeMonth: 4.9,
    failures: 3,
    mttr: '52 min',
    mtbf: '58 hr',
    repeatFailureCount: 1,
    openInvestigations: 1,
    openCorrectiveActions: 1,
    overdueCorrectiveActions: 0,
    highRiskFmeaItems: 1,
    healthReasons: ['Recent pump seal failure', 'Corrective action still open'],
    recurringFlags: ['Same component', 'Failures repeated within 90 days'],
    downtimeHistory: [['2026-07-12', 'AFNZ-DT-2026-0003', '52 min', 'Mechanical', 'Meat pump seal failure', 'Seal kit replacement assigned', 'Corrective Actions']],
    repairs: [['2026-07-12', 'Replaced pump seal kit', 'Liam Moore', 'Seal kit', 'Permanent', 'Pressure stable after restart', 'AFNZ-DT-2026-0003', 'AFNZ-INV-2026-0003']],
    investigations: ['AFNZ-INV-2026-0003: Pump seal failure'],
    fmea: ['High risk: pump seal leakage'],
    trends: ['Pressure variation before failure', 'Seal wear trend requires monitoring']
  },
  {
    slug: 'leepack-1',
    name: 'Leepack 1',
    department: 'Packing',
    currentStatus: 'Attention',
    healthScore: 63,
    totalDowntimeMonth: 8.2,
    failures: 8,
    mttr: '24 min',
    mtbf: '19 hr',
    repeatFailureCount: 5,
    openInvestigations: 1,
    openCorrectiveActions: 3,
    overdueCorrectiveActions: 1,
    highRiskFmeaItems: 1,
    healthReasons: ['Packing film jams repeated within 30 days', 'Same repair repeated', 'Open corrective actions overdue'],
    recurringFlags: ['Same failure mode', 'Same component', 'Same repair repeated', 'Failures repeated within 30 days', 'Failures repeated within 90 days'],
    downtimeHistory: [['2026-07-11', 'AFNZ-DT-2026-0005', '21 min', 'Operations', 'Packing film jam at forming shoulder', 'Changeover checklist review', 'Returned for Clarification']],
    repairs: [['2026-07-10', 'Adjusted film forming shoulder', 'Packing Lead', 'None', 'Temporary', 'Film tracked correctly for 2 hours', 'AFNZ-DT-2026-0011', 'AFNZ-INV-2026-0011']],
    investigations: ['AFNZ-INV-2026-0005: Film tracking recurrence'],
    fmea: ['Medium risk: film path misalignment'],
    trends: ['Repeat jams mostly after product changeover', 'Operator setup variation suspected']
  }
];

const engineeringDemo = {
  investigator: 'Engineering review pending',
  mechanicalFindings: 'Read-only until Engineering completes inspection.',
  electricalFindings: 'Read-only until Engineering completes inspection.',
  controlsFindings: 'Read-only until Engineering completes inspection.',
  inspectionPerformed: 'Guarding, drive, sensor, and utility checks to be confirmed.',
  partsReplaced: 'Not confirmed.',
  adjustmentPerformed: 'Not confirmed.',
  temporaryRepair: 'Not confirmed.',
  confirmedDirectCause: 'Not confirmed by Engineering.',
  contributingCauses: 'Awaiting Engineering review.',
  permanentCorrectiveAction: 'Pending.',
  preventiveAction: 'Pending.',
  completionDate: '',
  attachments: 'Engineering attachments pending.',
  rcaRequired: 'To be assessed',
  approval: 'Not approved'
};

function calculateDowntimeMinutes(startDateTime, endDateTime, ongoing) {
  if (!startDateTime) return 0;
  const start = new Date(startDateTime).getTime();
  const end = ongoing ? Date.now() : new Date(endDateTime).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 0;
  return Math.round((end - start) / 60000);
}

function readStoredArray(key, fallback = []) {
  if (typeof window === 'undefined') return fallback;
  try {
    const stored = window.localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

function writeStoredArray(key, records) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(records));
  window.dispatchEvent(new Event('afnz-data-updated'));
}

function appendStoredRecord(key, record) {
  const current = readStoredArray(key, []);
  writeStoredArray(key, [record, ...current]);
}

function countBy(events, key) {
  return events.reduce((totals, event) => {
    const label = event[key] || 'Unknown';
    totals[label] = (totals[label] || 0) + event.minutes;
    return totals;
  }, {});
}

function ShellPage({ title, eyebrow, children }) {
  return (
    <div className="space-y-5">
      <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-factory-teal dark:text-cyan-300">{eyebrow}</div>
          <h1 className="mt-1 text-2xl font-semibold text-factory-ink dark:text-white">{title}</h1>
        </div>
        <div className="rounded-md border border-factory-line bg-white px-3 py-2 text-sm font-medium text-factory-steel shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          Shift B | 06:00 - 14:00
        </div>
      </section>
      {children}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, note, tone = 'teal' }) {
  const tones = {
    teal: 'bg-factory-teal/10 text-factory-teal dark:bg-cyan-400/10 dark:text-cyan-300',
    amber: 'bg-factory-safety/20 text-factory-amber dark:bg-amber-400/10 dark:text-amber-300',
    green: 'bg-factory-green/10 text-factory-green dark:bg-emerald-400/10 dark:text-emerald-300',
    red: 'bg-factory-red/10 text-factory-red dark:bg-red-400/10 dark:text-red-300'
  };

  return (
    <article className="rounded-lg border border-factory-line bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-factory-ink dark:text-white">{value}</p>
        </div>
        <div className={`rounded-md p-2 ${tones[tone]}`}>
          <Icon size={20} />
        </div>
      </div>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{note}</p>
    </article>
  );
}

function Panel({ title, icon: Icon, children, action }) {
  return (
    <section className="rounded-lg border border-factory-line bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3 border-b border-factory-line px-4 py-3 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <Icon size={18} className="text-factory-teal dark:text-cyan-300" />
          <h2 className="font-semibold text-factory-ink dark:text-white">{title}</h2>
        </div>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function StatusTable({ rows = productionLines }) {
  return (
    <div className="overflow-hidden rounded-md border border-factory-line dark:border-slate-700">
      <div className="grid grid-cols-[1.3fr_0.8fr_0.8fr] bg-factory-panel px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400 sm:grid-cols-[1.4fr_0.8fr_0.8fr_1.2fr]">
        <span>Area</span>
        <span>Status</span>
        <span>Availability</span>
        <span className="hidden sm:block">Note</span>
      </div>
      {rows.map(([area, status, metric, note]) => (
        <div key={area + note} className="grid grid-cols-[1.3fr_0.8fr_0.8fr] border-t border-factory-line px-3 py-3 text-sm dark:border-slate-700 sm:grid-cols-[1.4fr_0.8fr_0.8fr_1.2fr]">
          <span className="font-medium text-factory-ink dark:text-white">{area}</span>
          <span className={status === 'Attention' ? 'text-factory-red' : 'text-factory-green'}>{status}</span>
          <span>{metric}</span>
          <span className="hidden text-slate-500 dark:text-slate-400 sm:block">{note}</span>
        </div>
      ))}
    </div>
  );
}

function PlaceholderGrid({ items }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {items.map(({ icon: Icon, title, text }) => (
        <article key={title} className="rounded-lg border border-factory-line bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <Icon size={22} className="text-factory-teal dark:text-cyan-300" />
          <h2 className="mt-3 font-semibold text-factory-ink dark:text-white">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{text}</p>
        </article>
      ))}
    </div>
  );
}

const inputClass = 'w-full rounded-md border border-factory-line bg-white px-3 py-2.5 text-sm text-factory-ink shadow-sm outline-none transition focus:border-factory-teal focus:ring-2 focus:ring-factory-teal/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white';

function FormField({ label, children, span = '', required = false, help = '', error = '' }) {
  return (
    <label className={`block ${span}`}>
      <span className="text-sm font-semibold text-factory-steel dark:text-slate-300">
        {label}{required ? <span className="text-factory-red"> *</span> : null}
      </span>
      {help ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{help}</p> : null}
      <div className="mt-2">{children}</div>
      {error ? <p className="mt-1 text-xs font-semibold text-factory-red">{error}</p> : null}
    </label>
  );
}

function SeverityBadge({ severity }) {
  const tones = {
    Low: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300',
    Medium: 'bg-cyan-100 text-factory-teal dark:bg-cyan-400/10 dark:text-cyan-300',
    High: 'bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
    Critical: 'bg-red-100 text-red-700 dark:bg-red-400/10 dark:text-red-300'
  };
  return <span className={`rounded-md px-2 py-1 text-xs font-semibold ${tones[severity]}`}>{severity}</span>;
}

function BarList({ data }) {
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...rows.map(([, value]) => value), 1);
  return (
    <div className="space-y-3">
      {rows.map(([label, value]) => (
        <div key={label}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="font-medium text-factory-ink dark:text-white">{label}</span>
            <span className="text-slate-500 dark:text-slate-400">{value} min</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-factory-panel dark:bg-slate-800">
            <div className="h-2 rounded-full bg-factory-teal" style={{ width: `${Math.max((value / max) * 100, 8)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function sumMinutes(events) {
  return events.reduce((total, event) => total + (Number(event.minutes) || 0), 0);
}

function groupMinutes(events, keySelector) {
  return events.reduce((totals, event) => {
    const label = keySelector(event) || 'Not recorded';
    totals[label] = (totals[label] || 0) + (Number(event.minutes) || 0);
    return totals;
  }, {});
}

function getDashboardDate(event) {
  const date = new Date(event.date || event.startDateTime);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getWeekLabel(date) {
  const start = new Date(date.getFullYear(), 0, 1);
  const dayOffset = Math.floor((date - start) / 86400000);
  return `W${String(Math.ceil((dayOffset + start.getDay() + 1) / 7)).padStart(2, '0')}`;
}

function getMonthLabel(date) {
  return date.toLocaleString('en-US', { month: 'short' });
}

function getPeriodMinutes(events) {
  const dates = events.map(getDashboardDate).filter(Boolean);
  if (!dates.length) return 7 * 24 * 60;
  const min = Math.min(...dates.map((date) => date.getTime()));
  const max = Math.max(...dates.map((date) => date.getTime()));
  const days = Math.max(Math.ceil((max - min) / 86400000) + 1, 1);
  return days * 24 * 60;
}

function getAvailability(totalDowntimeMinutes, plannedMinutes) {
  if (!plannedMinutes) return 100;
  return Math.max(0, Math.min(100, ((plannedMinutes - totalDowntimeMinutes) / plannedMinutes) * 100));
}

function responsibilityBucket(value) {
  const text = String(value || '').toLowerCase();
  if (text.includes('operation')) return 'Operations';
  if (text.includes('mechanical')) return 'Mechanical';
  if (text.includes('electrical')) return 'Electrical';
  if (text.includes('instrument')) return 'Instrumentation';
  if (text.includes('utilit')) return 'Utilities';
  return 'Other';
}

function getTopEntries(data, limit = 10) {
  return Object.entries(data)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

function buildAvailabilityTrend(events, mode) {
  const grouped = events.reduce((totals, event) => {
    const date = getDashboardDate(event);
    if (!date) return totals;
    const key = mode === 'Monthly' ? getMonthLabel(date) : getWeekLabel(date);
    if (!totals[key]) {
      const from = mode === 'Monthly'
        ? new Date(date.getFullYear(), date.getMonth(), 1)
        : new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay());
      const to = mode === 'Monthly'
        ? new Date(date.getFullYear(), date.getMonth() + 1, 0)
        : new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
      totals[key] = { minutes: 0, from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
    }
    totals[key].minutes += Number(event.minutes) || 0;
    return totals;
  }, {});

  return Object.entries(grouped).slice(-12).map(([label, period]) => ({
    label,
    value: getAvailability(period.minutes, mode === 'Monthly' ? 30 * 24 * 60 : 7 * 24 * 60),
    minutes: period.minutes,
    from: period.from,
    to: period.to
  }));
}

function buildDowntimeTrend(events, mode) {
  const grouped = events.reduce((totals, event) => {
    const date = getDashboardDate(event);
    if (!date) return totals;
    const key = mode === 'Monthly'
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      : mode === 'YTD'
        ? String(date.getFullYear())
        : `${date.getFullYear()}-${getWeekLabel(date)}`;
    if (!totals[key]) totals[key] = { minutes: 0, from: '', to: '' };
    totals[key].minutes += Number(event.minutes) || 0;
    const isoDate = date.toISOString().slice(0, 10);
    totals[key].from = !totals[key].from || isoDate < totals[key].from ? isoDate : totals[key].from;
    totals[key].to = !totals[key].to || isoDate > totals[key].to ? isoDate : totals[key].to;
    return totals;
  }, {});

  return Object.entries(grouped)
    .sort(([left], [right]) => left.localeCompare(right))
    .slice(mode === 'YTD' ? -4 : -12)
    .map(([label, period]) => ({ label, value: period.minutes, ...period }));
}

function formatDuration(minutes) {
  const safeMinutes = Math.max(Number(minutes) || 0, 0);
  return {
    hours: `${(safeMinutes / 60).toLocaleString(undefined, { maximumFractionDigits: 1 })} hrs`,
    minutes: `(${Math.round(safeMinutes).toLocaleString()} min)`
  };
}

function durationText(minutes) {
  const duration = formatDuration(minutes);
  return `${duration.hours} ${duration.minutes}`;
}

function buildWorkQueueLink(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  });
  return `/work-queue${search.toString() ? `?${search.toString()}` : ''}`;
}

function getDateRangeLabel(events) {
  const dates = events.map(getDashboardDate).filter(Boolean).sort((a, b) => a - b);
  if (!dates.length) return 'No date range';
  return `${dates[0].toISOString().slice(0, 10)} to ${dates[dates.length - 1].toISOString().slice(0, 10)}`;
}

function ChartEmpty() {
  return <div className="rounded-md bg-factory-panel p-4 text-sm font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">No data available for the selected filters.</div>;
}

function ChartHeader({ total, dateRange, axis = 'X: Category | Y: Value', legend = [], drill = 'Click any data point to drill down' }) {
  return (
    <div className="mb-3 flex flex-col gap-2 text-xs text-slate-500 dark:text-slate-400">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span><strong className="text-factory-ink dark:text-white">Total:</strong> {total}</span>
        <span><strong className="text-factory-ink dark:text-white">Date range:</strong> {dateRange}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{axis}</span>
        <span className="font-semibold text-factory-teal dark:text-cyan-300">{drill}</span>
      </div>
      {legend.length ? (
        <div className="flex flex-wrap gap-3">
          {legend.map(([label, color]) => <span key={label} className="flex items-center gap-2"><span className={`h-3 w-3 rounded-sm ${color}`} /> {label}</span>)}
        </div>
      ) : null}
    </div>
  );
}

function ExecutiveKpiCard({ label, value, note, icon: Icon, tone = 'teal', to }) {
  const tones = {
    teal: 'border-l-factory-teal',
    amber: 'border-l-factory-amber',
    red: 'border-l-factory-red',
    green: 'border-l-factory-green',
    slate: 'border-l-slate-500'
  };
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-factory-ink dark:text-white">{value}</p>
        </div>
        <Icon size={20} className="text-factory-teal dark:text-cyan-300" />
      </div>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{note}</p>
      <p className="mt-2 text-xs font-semibold text-factory-teal dark:text-cyan-300">View records</p>
    </>
  );

  return to ? (
    <Link to={to} className={`rounded-md border border-l-4 border-factory-line bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-factory-teal hover:shadow-md dark:border-slate-700 dark:bg-slate-900 ${tones[tone]}`}>
      {content}
    </Link>
  ) : <article className={`rounded-md border border-l-4 border-factory-line bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 ${tones[tone]}`}>{content}</article>;
}

function TrendChart({ data, total, dateRange, linkParams = {} }) {
  if (!data.length) return <ChartEmpty />;
  const max = Math.max(...data.map((item) => item.value), 100);
  return (
    <>
      <ChartHeader total={total} dateRange={dateRange} axis="X: Period | Y: Availability %" legend={[['Availability', 'bg-factory-teal']]} />
      <div className="flex h-64 items-end gap-2 border-b border-l border-factory-line px-2 pt-4 dark:border-slate-700">
        {data.map((item) => (
          <Link key={item.label} to={buildWorkQueueLink({ ...linkParams, dateFrom: item.from, dateTo: item.to })} className="flex flex-1 flex-col items-center justify-end gap-2 transition hover:opacity-80" title={`${item.label}: ${item.value.toFixed(1)}%, ${durationText(item.minutes)} downtime`}>
            <span className="text-center text-[11px] font-semibold text-factory-ink dark:text-white">{item.value.toFixed(1)}%</span>
            <div className="w-full rounded-t bg-factory-teal transition-all duration-300" style={{ height: `${Math.max((item.value / max) * 180, 18)}px` }} />
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{item.label}</span>
          </Link>
        ))}
      </div>
    </>
  );
}

function DowntimeTrendWidget({ title, events, type, department, dateRange }) {
  const modes = ['Weekly', 'Monthly', 'YTD'];
  const series = modes.map((mode) => ({ mode, data: buildDowntimeTrend(events, mode) }));
  const total = sumMinutes(events);
  const tone = type === 'Planned' ? 'bg-factory-amber' : 'bg-factory-red';

  return (
    <Panel title={title} icon={type === 'Planned' ? CalendarClock : AlertCircle}>
      {!events.length ? <ChartEmpty /> : (
        <>
          <ChartHeader
            total={durationText(total)}
            dateRange={dateRange}
            axis="X: Period | Y: Downtime minutes"
            legend={[[type, tone]]}
          />
          <div className="grid gap-4 lg:grid-cols-3">
            {series.map(({ mode, data }) => {
              const visible = data.slice(-6);
              const max = Math.max(...visible.map((item) => item.value), 1);
              return (
                <div key={mode} className="rounded-md border border-factory-line p-3 dark:border-slate-700">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold text-factory-ink dark:text-white">{mode} Trend</span>
                    <span className="text-xs text-slate-500">{durationText(sumMinutes(events))}</span>
                  </div>
                  <div className="space-y-2">
                    {visible.map((item) => (
                      <Link
                        key={item.label}
                        to={buildWorkQueueLink({
                          department: department === 'All' ? '' : department,
                          plannedType: type,
                          dateFrom: item.from,
                          dateTo: item.to
                        })}
                        className="block rounded p-1 transition hover:bg-factory-panel dark:hover:bg-slate-800"
                      >
                        <div className="flex justify-between gap-2 text-xs">
                          <span className="font-medium">{item.label}</span>
                          <span>{durationText(item.value)}</span>
                        </div>
                        <div className="mt-1 h-2 rounded bg-factory-panel dark:bg-slate-800">
                          <div className={`h-2 rounded ${tone}`} style={{ width: `${Math.max((item.value / max) * 100, 3)}%` }} />
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {type === 'Planned'
              ? 'Includes preventive maintenance, planned shutdowns, cleaning, and changeovers.'
              : 'Includes mechanical, electrical, utilities, operator error, and material blockage events.'}
          </p>
        </>
      )}
    </Panel>
  );
}

function HorizontalBarChart({ rows, valueFormatter = durationText, limit = 10, total = '', dateRange = '', axis = 'X: Value | Y: Category', getLink }) {
  const visibleRows = rows.slice(0, limit);
  if (!visibleRows.length || visibleRows.every(([, value]) => !value)) return <ChartEmpty />;
  const max = Math.max(...visibleRows.map(([, value]) => value), 1);
  return (
    <>
      <ChartHeader total={total} dateRange={dateRange} axis={axis} legend={[['Downtime', 'bg-factory-teal']]} />
      <div className="space-y-3">
        {visibleRows.map(([label, value]) => {
          const content = (
            <>
              <div className="flex justify-between gap-3 text-sm">
                <span className="truncate font-medium text-factory-ink dark:text-white">{label}</span>
                <span className="shrink-0 text-slate-500 dark:text-slate-400">{valueFormatter(value)}</span>
              </div>
              <div className="mt-2 h-4 rounded bg-factory-panel dark:bg-slate-800">
                <div className="h-4 rounded bg-factory-teal transition-all duration-300" style={{ width: `${Math.max((value / max) * 100, 4)}%` }} />
              </div>
            </>
          );
          return getLink ? <Link key={label} to={getLink(label)} className="block transition hover:opacity-80" title={`${label}: ${valueFormatter(value)}`}>{content}</Link> : <div key={label}>{content}</div>;
        })}
      </div>
    </>
  );
}

function StackedBarChart({ rows, total, dateRange, getLink }) {
  if (!rows.length || rows.every((row) => !row.planned && !row.unplanned)) return <ChartEmpty />;
  return (
    <>
      <ChartHeader total={total} dateRange={dateRange} axis="X: Downtime minutes | Y: Department" legend={[['Planned', 'bg-factory-amber'], ['Unplanned', 'bg-factory-red']]} />
      <div className="space-y-4">
        {rows.map(({ label, planned, unplanned }) => {
        const total = Math.max(planned + unplanned, 1);
        return (
          <Link key={label} to={getLink ? getLink(label) : buildWorkQueueLink()} className="block transition hover:opacity-80">
            <div className="flex justify-between gap-3 text-sm">
              <span className="font-medium text-factory-ink dark:text-white">{label}</span>
              <span className="text-slate-500 dark:text-slate-400">{durationText(total)}</span>
            </div>
            <div className="mt-2 flex h-4 overflow-hidden rounded bg-factory-panel dark:bg-slate-800">
              <div className="bg-factory-amber text-[10px] font-semibold text-white" style={{ width: `${(planned / total) * 100}%` }} title={`Planned ${durationText(planned)}`} />
              <div className="bg-factory-red text-[10px] font-semibold text-white" style={{ width: `${(unplanned / total) * 100}%` }} title={`Unplanned ${durationText(unplanned)}`} />
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Planned {durationText(planned)}</span>
              <span>Unplanned {durationText(unplanned)}</span>
            </div>
          </Link>
        );
      })}
      </div>
    </>
  );
}

function RankingTable({ rows, columns }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead>
          <tr className="border-b border-factory-line text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
            {columns.map((column) => <th key={column} className="py-3 pr-3">{column}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join('-')} className="border-b border-factory-line dark:border-slate-700">
              {row.map((cell, index) => <td key={cell + index} className="py-3 pr-3">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function daysSince(dateValue) {
  const date = getDashboardDate({ date: dateValue });
  if (!date) return 0;
  return Math.max(0, Math.floor((Date.now() - date.getTime()) / 86400000));
}

function agingTone(days, yellow = 2, red = 5) {
  if (days >= red) return 'red';
  if (days >= yellow) return 'yellow';
  return 'green';
}

function AgingBadge({ days }) {
  const tone = agingTone(days);
  const classes = {
    green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300',
    yellow: 'bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
    red: 'bg-red-100 text-red-700 dark:bg-red-400/10 dark:text-red-300'
  };
  return <span className={`rounded-md px-2 py-1 text-xs font-semibold ${classes[tone]}`}>{tone === 'red' ? 'Overdue' : `${days}d`}</span>;
}

function AgingList({ title, events, emptyText }) {
  return (
    <div className="rounded-md border border-factory-line bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-factory-ink dark:text-white">{title}</h3>
        <span className="rounded-md bg-factory-panel px-2 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{events.length}</span>
      </div>
      <div className="space-y-2">
        {events.length ? events.slice(0, 5).map((event) => {
          const age = daysSince(event.date || event.startDateTime);
          return (
            <Link key={event.downtimeReference || event.id} to={`/downtime-case/${event.downtimeReference}`} className="flex items-center justify-between gap-3 rounded-md bg-factory-panel p-2 text-sm transition hover:bg-cyan-50 dark:bg-slate-800 dark:hover:bg-slate-700">
              <span className="min-w-0">
                <span className="block truncate font-semibold text-factory-ink dark:text-white">{event.downtimeReference}</span>
                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{event.machine} - {event.workflowStatus}</span>
              </span>
              <AgingBadge days={age} />
            </Link>
          );
        }) : <p className="text-sm text-slate-500 dark:text-slate-400">{emptyText}</p>}
      </div>
    </div>
  );
}

function getAiConfidence(record) {
  const similar = getCombinedWorkQueueEvents()
    .filter((event) => event.downtimeReference !== record.downtimeReference)
    .filter((event) => event.machine === record.machine || event.department === record.department || event.initialResponsibilityCategory === record.initialResponsibilityCategory);
  const confidence = Math.min(92, 35 + similar.length * 6 + (record.symptoms?.length || 0) * 5 + (record.alarmCode ? 8 : 0));
  return {
    confidence,
    similarCount: similar.length,
    mostSimilarCase: similar[0]?.downtimeReference || similar[0]?.id || 'No similar case found',
    mostSimilarMachine: similar[0]?.machine || record.machine || 'Not available'
  };
}

function getMachineIntelligence(machine) {
  const events = getCombinedWorkQueueEvents().filter((event) => event.machine === machine.name);
  const downtimeMinutes = sumMinutes(events);
  const commonFailure = getTopEntries(groupMinutes(events, (event) => event.initialResponsibilityCategory || 'Unknown'), 1)[0]?.[0] || 'Not recorded';
  const commonCause = getTopEntries(groupMinutes(events, (event) => event.confirmedCause || event.description || 'Not recorded'), 1)[0]?.[0] || 'Not recorded';
  return {
    events,
    lastDowntime: events.sort((a, b) => getEventTimestamp(b) - getEventTimestamp(a))[0]?.date || 'No downtime recorded',
    downtimesThisYear: events.filter((event) => getReferenceYear(event.date) === '2026').length,
    openRca: events.filter((event) => event.rcaRequired === 'Yes' || event.rcaRecommended).length,
    averageRepairTime: events.length ? `${Math.round(downtimeMinutes / events.length)} min` : machine.mttr,
    mostCommonFailure: commonFailure,
    mostCommonRootCause: commonCause,
    pmDue: machine.overdueCorrectiveActions > 0 ? 'Overdue' : machine.healthScore < 70 ? 'Due this week' : 'On schedule'
  };
}

function buildGlobalSearchRows(events, query) {
  if (!query.trim()) return [];
  const term = query.toLowerCase();
  return events.filter((event) => [
    event.downtimeReference,
    event.machine,
    event.department,
    event.product,
    event.productSku,
    event.batchNumber,
    event.reporter,
    event.reporterName,
    event.assignedInvestigator,
    event.symptoms?.join(' '),
    event.initialResponsibilityCategory,
    event.confirmedCause,
    event.rcaReference,
    event.fmeaLink,
    event.correctiveAction
  ].join(' ').toLowerCase().includes(term)).slice(0, 8);
}

function NotificationCenter({ events }) {
  const notifications = [
    ...events.filter((event) => event.rcaRequired === 'Yes').slice(0, 3).map((event) => ['Overdue RCA', event]),
    ...events.filter((event) => normalizeWorkflowStatus(event.workflowStatus) === 'Submitted for Supervisor Approval').slice(0, 3).map((event) => ['Pending Supervisor Approval', event]),
    ...events.filter((event) => normalizeWorkflowStatus(event.workflowStatus) === 'Engineering Investigation').slice(0, 3).map((event) => ['Pending Engineering Investigation', event]),
    ...events.filter((event) => event.repeatFailure).slice(0, 3).map((event) => ['Repeat Failure', event]),
    ...machineProfiles.filter((machine) => machine.overdueCorrectiveActions || machine.healthScore < 70).slice(0, 3).map((machine) => ['Preventive Maintenance Due', { downtimeReference: machine.slug, machine: machine.name, workflowStatus: machine.currentStatus }]),
    ...events.filter((event) => getAiConfidence(event).similarCount > 5).slice(0, 3).map((event) => ['AI Similar Incident Alert', event])
  ];

  return (
    <div className="space-y-2">
      {notifications.slice(0, 10).map(([label, event], index) => (
        <div key={`${label}-${event.downtimeReference || event.machine}-${index}`} className="rounded-md border border-factory-line bg-factory-panel p-3 dark:border-slate-700 dark:bg-slate-800">
          <div className="text-xs font-semibold uppercase tracking-wide text-factory-red dark:text-red-300">{label}</div>
          <div className="mt-1 text-sm font-semibold text-factory-ink dark:text-white">{event.downtimeReference || event.machine}</div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{event.machine} - {event.workflowStatus}</p>
        </div>
      ))}
    </div>
  );
}

function getDashboardDateRange(filter) {
  const today = new Date('2026-07-15T00:00:00');
  if (filter.dateMode === 'Today') {
    const value = today.toISOString().slice(0, 10);
    return { from: value, to: value };
  }
  if (filter.dateMode === 'This Week') {
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
  }
  if (filter.dateMode === 'This Month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
  }
  if (filter.dateMode === 'Custom') return { from: filter.dateFrom, to: filter.dateTo };
  return { from: '', to: '' };
}

function filterDashboardEvents(events, filter) {
  const range = getDashboardDateRange(filter);
  return events.filter((event) => {
    const eventDate = event.date || event.startDateTime?.slice(0, 10) || '';
    const status = event.workflowStatus || '';
    const statusMatch =
      filter.status === 'All' ||
      (filter.status === 'Open' && normalizeWorkflowStatus(status) !== 'Closed' && status !== 'Historical Record') ||
      (filter.status === 'Closed' && normalizeWorkflowStatus(status) === 'Closed') ||
      (filter.status === 'Engineering Investigation' && normalizeWorkflowStatus(status) === 'Engineering Investigation') ||
      (filter.status === 'RCA' && (event.rcaRequired === 'Yes' || event.rcaRecommended));

    return (
      (filter.department === 'All' || event.department === filter.department) &&
      (filter.downtime === 'All' || (filter.downtime === 'Planned' ? isPlannedDowntime(event) : !isPlannedDowntime(event))) &&
      statusMatch &&
      (!range.from || eventDate >= range.from) &&
      (!range.to || eventDate <= range.to)
    );
  });
}

function isPlannedDowntime(event) {
  return String(event.plannedType || '').trim().toLowerCase() === 'planned';
}

function generateAiAnalysis(form, downtimeMinutes) {
  const similarIncidents = getCombinedWorkQueueEvents()
    .filter((event) => event.machine === form.machine || event.department === form.department || event.initialResponsibilityCategory === form.initialResponsibilityCategory)
    .slice(0, 3);

  const confidencePercent = Math.min(92, 35 + similarIncidents.length * 10 + form.symptoms.length * 5 + (form.alarmCode ? 8 : 0));
  return {
    confidencePercent,
    similarIncidentCount: similarIncidents.length,
    mostSimilarHistoricalCase: similarIncidents[0]?.downtimeReference || similarIncidents[0]?.id || 'No similar case found',
    mostSimilarMachine: similarIncidents[0]?.machine || form.machine,
    incidentSummary: `${form.machine} in ${form.department} reported ${downtimeMinutes} minutes of ${form.plannedType.toLowerCase()} downtime for ${form.productSku || 'the current product'}.`,
    reportedFacts: [
      `Reporter: ${form.reporterName || 'Not provided'}`,
      `Product: ${form.productSku || 'Not provided'}`,
      `Symptoms: ${form.symptoms.length ? form.symptoms.join(', ') : 'No symptoms selected'}`,
      `Alarm/fault code: ${form.alarmCode || 'None reported'}`
    ],
    possibleCauses: [
      {
        cause: form.initialResponsibilityCategory,
        relevance: 'This was the initial responsibility category selected by the reporter.',
        support: 'Matching symptoms, inspection evidence, repeat events, or alarm history would support this cause.',
        ruleOut: 'Normal inspection findings, no repeat fault, and stable machine signals would reduce likelihood.'
      },
      {
        cause: 'Operations setup or product condition',
        relevance: 'Operator observations and product flow issues can indicate setup, blockage, or material variation.',
        support: 'Photos, product build-up, blockage, or immediate recovery after adjustment would support this.',
        ruleOut: 'No blockage, no product variation, and confirmed component failure would rule this down.'
      },
      {
        cause: 'Control or sensor fault',
        relevance: 'Alarm codes, trips, gates, temperature, and pressure symptoms often require controls checks.',
        support: 'Fault logs, sensor mismatch, or repeat code occurrence would support this cause.',
        ruleOut: 'Clean fault history and mechanically visible failure would make it less likely.'
      }
    ],
    recommendedEngineeringChecks: [
      'Review fault history and alarm timestamps.',
      'Inspect affected machine guards, drives, sensors, and utilities.',
      'Compare this event with recent downtime on the same machine and product.',
      'Confirm whether temporary actions restored normal operation or only reduced symptoms.'
    ],
    similarHistoricalIncidents: similarIncidents.map((event) => `${event.id}: ${event.machine} - confirmed cause: ${event.confirmedCause}; corrective action: ${event.correctiveAction}`),
    risks: {
      safety: form.severity === 'Critical' ? 'High - isolate equipment before inspection.' : 'Review guarding, stored energy, and restart conditions.',
      foodSafety: form.productionImpact ? 'Assess hold requirements and contamination risk.' : 'No specific food safety impact reported yet.',
      productQuality: form.productSku ? 'Confirm affected product disposition and quality checks.' : 'Product details are incomplete.',
      equipmentDamage: form.symptoms.includes('Vibration') || form.symptoms.includes('Overheating') ? 'Elevated equipment damage risk.' : 'Damage risk requires Engineering confirmation.'
    },
    rcaRecommendation: form.severity === 'High' || form.severity === 'Critical' || downtimeMinutes > 30 ? 'RCA recommended' : 'RCA may not be required unless repeat failure is confirmed',
    fmeaRecommendation: similarIncidents.length >= 2 ? 'Repeated similar failures detected. Review the existing FMEA or create a new FMEA line item for this failure mode.' : 'Monitor for repeat failure before creating a new FMEA item.',
    confidenceLevel: form.symptoms.length && form.whatHappened && form.immediateActionTaken ? 'Medium' : 'Low',
    missingInformation: [
      !form.whatWasObserved && 'Detailed observation from the line',
      !form.alarmCode && 'Alarm or fault code',
      !form.productionImpact && 'Production impact and product disposition',
      !form.attachments.length && 'Photo or video evidence'
    ].filter(Boolean)
  };
}

function validateDirectDowntime(form, downtimeMinutes) {
  const errors = {};
  const hasPerson = form.personsInvolved.some((person) => person.trim());

  if (!form.reporterName.trim()) errors.reporterName = 'Reporter Name is required.';
  if (!form.department) errors.department = 'Department is required.';
  if (!form.machine) errors.machine = 'Machine is required.';
  if (!form.productSku.trim()) errors.productSku = 'Product / SKU is required.';
  if (!form.plannedType) errors.plannedType = 'Planned or Unplanned is required.';
  if (!form.initialResponsibilityCategory) errors.initialResponsibilityCategory = 'Initial Responsibility Category is required.';
  if (!form.startDateTime) errors.startDateTime = 'Downtime Start Date and Time is required.';
  if (!form.ongoing && !form.endDateTime) errors.endDateTime = 'End Date and Time is required unless Ongoing Downtime is selected.';
  if (!form.ongoing && form.startDateTime && form.endDateTime && downtimeMinutes <= 0) errors.duration = 'Duration must be greater than zero.';
  if (!form.whatHappened.trim()) errors.whatHappened = 'What Happened is required.';
  if (!form.whatWasObserved.trim()) errors.whatWasObserved = 'What Was Observed is required.';
  if (!form.immediateActionTaken.trim()) errors.immediateActionTaken = 'Immediate Action Taken is required.';
  if (!hasPerson) errors.personsInvolved = 'At least one person involved is required.';
  if (!form.productionImpact.trim()) errors.productionImpact = 'Production Impact is required.';
  if (form.symptoms.includes('Other') && !form.otherSymptoms.trim()) errors.otherSymptoms = 'Describe the other symptom or observation.';

  return errors;
}

export function AccessDenied() {
  return (
    <ShellPage title="Access Denied" eyebrow="Role-based access control">
      <div className="mx-auto max-w-2xl rounded-md border border-factory-line bg-white p-8 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-factory-red dark:bg-red-950/40"><LockKeyhole size={28} /></div>
        <h2 className="mt-5 text-xl font-semibold text-factory-ink dark:text-white">You do not have permission to view this dashboard</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Engineering Performance is restricted to the CEO, Engineering Manager, and System Administrator roles.</p>
        <Link to="/dashboard" className="mt-6 inline-flex rounded-md bg-factory-teal px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-800">Return to Dashboard</Link>
      </div>
    </ShellPage>
  );
}

function getEngineeringPerformanceRows(events) {
  return ['Ethan Clarke', 'Priya Nair', 'Liam Moore', 'Oliver Grant', 'Controls Team'].map((engineer) => {
    const jobs = events.filter((event) => event.assignedInvestigator === engineer);
    return [
      engineer,
      jobs.length,
      `${Math.max(1, Math.round(jobs.length * 1.4))}h`,
      `${jobs.length ? Math.round(sumMinutes(jobs) / jobs.length) : 0} min`,
      `${Math.max(2, jobs.length + 1)}d`,
      jobs.filter((event) => event.repeatFailure).length,
      `${Math.max(55, 92 - jobs.filter((event) => event.repeatFailure).length * 9)}%`,
      jobs.filter((event) => normalizeWorkflowStatus(event.workflowStatus) !== 'Closed').length
    ];
  });
}

export function EngineeringPerformance() {
  const rows = getEngineeringPerformanceRows(getCombinedWorkQueueEvents());
  return (
    <ShellPage title="Engineering Performance Dashboard" eyebrow="Restricted reliability management view">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Wrench} label="Jobs Assigned" value={rows.reduce((total, row) => total + Number(row[1]), 0)} note="Current Engineering workload" tone="teal" />
        <StatCard icon={Timer} label="Cases Waiting" value={rows.reduce((total, row) => total + Number(row[7]), 0)} note="Open Engineering queue" tone="amber" />
        <StatCard icon={History} label="Repeat After Repair" value={rows.reduce((total, row) => total + Number(row[5]), 0)} note="Cases requiring review" tone="red" />
        <StatCard icon={CheckCircle2} label="First-Time Fix" value="84%" note="Demo operational KPI" tone="green" />
      </div>
      <Panel title="Engineer Workload and Delivery" icon={BarChart3}>
        <RankingTable columns={['Engineer', 'Jobs Assigned', 'Avg Response', 'Avg Repair', 'Avg RCA', 'Repeat After Repair', 'First-Time Fix', 'Cases Waiting']} rows={rows} />
      </Panel>
    </ShellPage>
  );
}

function AvailabilityLineChart({ data, title, filterParams }) {
  if (!data.length) return <ChartEmpty />;
  const width = 720;
  const height = 230;
  const padding = 34;
  const xStep = data.length > 1 ? (width - padding * 2) / (data.length - 1) : 0;
  const points = data.map((item, index) => ({
    ...item,
    x: padding + index * xStep,
    y: Math.max(padding, Math.min(height - padding, padding + ((100 - item.value) / 15) * (height - padding * 2)))
  }));
  return (
    <div>
      <ChartHeader total={`${(data.reduce((total, item) => total + item.value, 0) / data.length).toFixed(1)}% average`} dateRange={`${data[0].from} to ${data[data.length - 1].to}`} axis="X: Period | Y: Availability %" legend={[[title, 'bg-factory-teal']]} />
      <Link to={buildWorkQueueLink(filterParams)} className="block overflow-x-auto" title="Open downtime records affecting availability">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-64 w-full min-w-[620px]" role="img" aria-label={`${title} line chart`}>
          {[85, 90, 95, 100].map((tick) => {
            const y = padding + ((100 - tick) / 15) * (height - padding * 2);
            return <g key={tick}><line x1={padding} x2={width - padding} y1={y} y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-700" /><text x="2" y={y + 4} className="fill-slate-500 text-[10px]">{tick}%</text></g>;
          })}
          <polyline points={points.map((point) => `${point.x},${point.y}`).join(' ')} fill="none" stroke="#087f8c" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((point) => <g key={point.label}><circle cx={point.x} cy={point.y} r="5" fill="#087f8c" stroke="white" strokeWidth="2" /><text x={point.x} y={point.y - 11} textAnchor="middle" className="fill-slate-800 text-[10px] font-semibold dark:fill-white">{point.value.toFixed(1)}%</text><text x={point.x} y={height - 7} textAnchor="middle" className="fill-slate-500 text-[10px]">{point.label}</text></g>)}
        </svg>
      </Link>
    </div>
  );
}

export function MachineAvailability() {
  const allEvents = importedHistoricalEvents.length ? importedHistoricalEvents : getCombinedWorkQueueEvents();
  const years = [...new Set(allEvents.map(getDashboardDate).filter(Boolean).map((date) => date.getFullYear()))].sort((a, b) => b - a);
  const [filters, setFilters] = useState({ department: 'All', machine: 'All', week: 'All', month: 'All', year: String(years[0] || new Date().getFullYear()) });
  const availableMachines = [...new Set(allEvents.filter((event) => filters.department === 'All' || event.department === filters.department).map((event) => event.machine || 'Unassigned'))].sort();
  const filteredEvents = useMemo(() => allEvents.filter((event) => {
    const date = getDashboardDate(event);
    if (!date || (filters.department !== 'All' && event.department !== filters.department) || (filters.machine !== 'All' && (event.machine || 'Unassigned') !== filters.machine)) return false;
    if (filters.year !== 'All' && String(date.getFullYear()) !== filters.year) return false;
    if (filters.month !== 'All' && String(date.getMonth() + 1) !== filters.month) return false;
    return filters.week === 'All' || getWeekLabel(date) === filters.week;
  }), [allEvents, filters]);
  const totalMinutes = sumMinutes(filteredEvents);
  const plantAvailability = getAvailability(totalMinutes, getPeriodMinutes(filteredEvents));
  const weekly = buildAvailabilityTrend(filteredEvents, 'Weekly');
  const monthly = buildAvailabilityTrend(filteredEvents, 'Monthly');
  const ytd = buildAvailabilityTrend(filteredEvents.filter((event) => {
    const date = getDashboardDate(event);
    return filters.year === 'All' || (date && String(date.getFullYear()) === filters.year);
  }), 'Monthly');
  const linkParams = { department: filters.department === 'All' ? '' : filters.department, machine: filters.machine === 'All' ? '' : filters.machine };
  const updateFilter = (field, value) => setFilters((current) => ({ ...current, [field]: value, ...(field === 'department' ? { machine: 'All' } : {}) }));

  return (
    <ShellPage title="Machine Availability" eyebrow="Department and plant availability intelligence">
      <Panel title="Availability Filters" icon={Search}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <FormField label="Department"><select className={inputClass} value={filters.department} onChange={(event) => updateFilter('department', event.target.value)}><option>All</option>{departmentOptions.map((department) => <option key={department}>{department}</option>)}</select></FormField>
          <FormField label="Machine"><select className={inputClass} value={filters.machine} onChange={(event) => updateFilter('machine', event.target.value)}><option>All</option>{availableMachines.map((machine) => <option key={machine}>{machine}</option>)}</select></FormField>
          <FormField label="Week"><select className={inputClass} value={filters.week} onChange={(event) => updateFilter('week', event.target.value)}><option>All</option>{Array.from({ length: 53 }, (_, index) => `W${String(index + 1).padStart(2, '0')}`).map((week) => <option key={week}>{week}</option>)}</select></FormField>
          <FormField label="Month"><select className={inputClass} value={filters.month} onChange={(event) => updateFilter('month', event.target.value)}><option value="All">All</option>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{new Date(2026, index, 1).toLocaleString('en-US', { month: 'long' })}</option>)}</select></FormField>
          <FormField label="Year"><select className={inputClass} value={filters.year} onChange={(event) => updateFilter('year', event.target.value)}><option>All</option>{years.map((year) => <option key={year}>{year}</option>)}</select></FormField>
        </div>
      </Panel>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <ExecutiveKpiCard icon={Gauge} label="Consolidated Plant Availability" value={`${plantAvailability.toFixed(1)}%`} note={`${durationText(totalMinutes)} downtime`} tone="green" to={buildWorkQueueLink(linkParams)} />
        {departmentOptions.map((department) => {
          const events = filteredEvents.filter((event) => event.department === department);
          const availability = getAvailability(sumMinutes(events), Math.max(getPeriodMinutes(events), 7 * 24 * 60));
          return <ExecutiveKpiCard key={department} icon={Building2} label={department} value={`${availability.toFixed(1)}%`} note="Machine availability" to={buildWorkQueueLink({ ...linkParams, department })} />;
        })}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Weekly Availability Trend" icon={BarChart3}><AvailabilityLineChart data={weekly} title="Weekly Availability" filterParams={linkParams} /></Panel>
        <Panel title="Monthly Availability Trend" icon={BarChart3}><AvailabilityLineChart data={monthly} title="Monthly Availability" filterParams={linkParams} /></Panel>
        <Panel title="Year-to-Date Availability Trend" icon={CalendarClock}><AvailabilityLineChart data={ytd} title="YTD Availability" filterParams={linkParams} /></Panel>
        <Panel title="Consolidated Plant Availability" icon={Factory}><AvailabilityLineChart data={monthly} title="All Departments" filterParams={linkParams} /></Panel>
      </div>
    </ShellPage>
  );
}

export function Dashboard() {
  const [globalSearch, setGlobalSearch] = useState('');
  const [dashboardFilter, setDashboardFilter] = useState({
    department: 'All',
    downtime: 'All',
    status: 'All',
    dateMode: 'All',
    dateFrom: '',
    dateTo: ''
  });
  const allEvents = getCombinedWorkQueueEvents();
  const historicalEvents = importedHistoricalEvents;
  const dashboardSourceEvents = historicalEvents.length ? historicalEvents : allEvents;
  const dashboardEvents = useMemo(() => filterDashboardEvents(dashboardSourceEvents, dashboardFilter), [dashboardSourceEvents, dashboardFilter]);
  const filteredAllEvents = useMemo(() => filterDashboardEvents(allEvents, dashboardFilter), [allEvents, dashboardFilter]);
  const filteredRange = getDashboardDateRange(dashboardFilter);
  const dateRangeLabel = getDateRangeLabel(dashboardEvents);
  const drillBase = {
    department: dashboardFilter.department === 'All' ? '' : dashboardFilter.department,
    plannedType: dashboardFilter.downtime === 'All' ? '' : dashboardFilter.downtime,
    dateFrom: filteredRange.from,
    dateTo: filteredRange.to
  };
  const totalDowntimeMinutes = sumMinutes(dashboardEvents);
  const plannedDowntimeMinutes = sumMinutes(dashboardEvents.filter(isPlannedDowntime));
  const unplannedDowntimeMinutes = Math.max(totalDowntimeMinutes - plannedDowntimeMinutes, 0);
  const plannedOperatingMinutes = getPeriodMinutes(dashboardEvents);
  const machineAvailability = getAvailability(totalDowntimeMinutes, plannedOperatingMinutes);
  const downtimePercent = plannedOperatingMinutes ? (totalDowntimeMinutes / plannedOperatingMinutes) * 100 : 0;
  const actualProductionHours = Math.max((plannedOperatingMinutes - totalDowntimeMinutes) / 60, 0);
  const openDowntimes = filteredAllEvents.filter((event) => normalizeWorkflowStatus(event.workflowStatus) !== 'Closed' && event.workflowStatus !== 'Historical Record').length;
  const pendingSupervisor = filteredAllEvents.filter((event) => normalizeWorkflowStatus(event.workflowStatus) === 'Submitted for Supervisor Approval').length;
  const engineeringQueue = filteredAllEvents.filter((event) => normalizeWorkflowStatus(event.workflowStatus) === 'Engineering Investigation').length;
  const openRca = filteredAllEvents.filter((event) => event.rcaRequired === 'Yes' || event.rcaRecommended).length;
  const correctiveActionsDue = filteredAllEvents.filter((event) => event.correctiveActionOpen || normalizeWorkflowStatus(event.workflowStatus) === 'RCA In Progress').length;
  const repeatFailures = filteredAllEvents.filter((event) => event.repeatFailure).length + machineProfiles.reduce((total, machine) => total + machine.repeatFailureCount, 0);
  const mttrMinutes = dashboardEvents.length ? Math.round(totalDowntimeMinutes / dashboardEvents.length) : 0;
  const mtbfHours = dashboardEvents.length ? Math.round((actualProductionHours / dashboardEvents.length) * 10) / 10 : 0;

  const weeklyTrend = buildAvailabilityTrend(dashboardEvents, 'Weekly');
  const monthlyTrend = buildAvailabilityTrend(dashboardEvents, 'Monthly');
  const departmentRows = departmentOptions.map((department) => [department, groupMinutes(dashboardEvents, (event) => event.department)[department] || 0]);
  const responsibilityRows = getTopEntries(groupMinutes(dashboardEvents, (event) => responsibilityBucket(event.initialResponsibilityCategory)))
    .filter(([label]) => ['Operations', 'Mechanical', 'Electrical', 'Instrumentation', 'Utilities'].includes(label));
  const machineRows = getTopEntries(groupMinutes(dashboardEvents, (event) => event.machine || 'Unassigned'), 10);
  const causeRows = getTopEntries(groupMinutes(dashboardEvents, (event) => event.confirmedCause || event.description || event.initialResponsibilityCategory), 8);
  const repeatRows = machineProfiles
    .map((machine) => [machine.name, machine.repeatFailureCount])
    .sort((a, b) => b[1] - a[1]);
  const departmentAvailabilityRows = departmentOptions.map((department) => {
    const departmentEvents = dashboardEvents.filter((event) => event.department === department);
    const departmentMinutes = sumMinutes(departmentEvents);
    const availability = getAvailability(departmentMinutes, Math.max(getPeriodMinutes(departmentEvents), 7 * 24 * 60));
    return [department, availability];
  });
  const machineHealthRows = [...machineProfiles]
    .sort((a, b) => a.healthScore - b.healthScore)
    .map((machine) => [machine.name, machine.department, `${machine.healthScore}%`, `${machine.totalDowntimeMonth}h`, machine.currentStatus]);
  const rcaStatusRows = [
    ['Open RCA', openRca],
    ['RCA Recommended', filteredAllEvents.filter((event) => event.rcaRecommended).length],
    ['RCA Required', filteredAllEvents.filter((event) => event.rcaRequired === 'Yes').length],
    ['Closed', filteredAllEvents.filter((event) => normalizeWorkflowStatus(event.workflowStatus) === 'Closed').length]
  ];
  const correctiveStatusRows = [
    ['Open Actions', correctiveActionsDue],
    ['Due This Week', machineProfiles.reduce((total, machine) => total + machine.openCorrectiveActions, 0)],
    ['Overdue', machineProfiles.reduce((total, machine) => total + machine.overdueCorrectiveActions, 0)],
    ['RCA In Progress', filteredAllEvents.filter((event) => normalizeWorkflowStatus(event.workflowStatus) === 'RCA In Progress').length]
  ];
  const pmCompletion = Math.max(0, 100 - machineProfiles.reduce((total, machine) => total + machine.overdueCorrectiveActions, 0) * 8);
  const rcaClosure = filteredAllEvents.length ? Math.round((filteredAllEvents.filter((event) => normalizeWorkflowStatus(event.workflowStatus) === 'Closed').length / filteredAllEvents.length) * 100) : 0;
  const aiInsights = [
    `${machineRows[0]?.[0] || 'No machine'} is the highest downtime contributor in the imported history.`,
    `${responsibilityRows[0]?.[0] || 'Operations'} is the leading responsibility category by downtime minutes.`,
    `Current calculated downtime rate is ${downtimePercent.toFixed(1)}% across the historical operating period.`,
    openRca > 0 ? `${openRca} records are flagged for RCA review or recommendation.` : 'No open RCA flags detected in the current demo view.'
  ];
  const searchRows = buildGlobalSearchRows(filteredAllEvents, globalSearch);
  const todayEvents = filteredAllEvents.filter((event) => event.date === '2026-07-13');
  const dailyDowntime = sumMinutes(todayEvents);
  const dailyAvailability = getAvailability(dailyDowntime, 24 * 60);
  const longestDowntime = [...todayEvents].sort((a, b) => (b.minutes || 0) - (a.minutes || 0))[0];
  const supervisorAging = filteredAllEvents.filter((event) => normalizeWorkflowStatus(event.workflowStatus) === 'Submitted for Supervisor Approval');
  const engineeringAging = filteredAllEvents.filter((event) => normalizeWorkflowStatus(event.workflowStatus) === 'Engineering Investigation');
  const rcaAging = filteredAllEvents.filter((event) => event.rcaRequired === 'Yes' || event.rcaRecommended);
  const correctiveAging = filteredAllEvents.filter((event) => event.correctiveActionOpen || normalizeWorkflowStatus(event.workflowStatus) === 'RCA In Progress');
  const setDashboardField = (field, value) => setDashboardFilter((current) => ({ ...current, [field]: value }));

  return (
    <ShellPage title="Executive Operations Dashboard" eyebrow="AFNZ reliability and production performance">
      <Panel title="Dashboard Filters" icon={Search}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <FormField label="Department">
            <select className={inputClass} value={dashboardFilter.department} onChange={(event) => setDashboardField('department', event.target.value)}>
              <option>All</option>
              {departmentOptions.map((department) => <option key={department}>{department}</option>)}
            </select>
          </FormField>
          <FormField label="Downtime">
            <select className={inputClass} value={dashboardFilter.downtime} onChange={(event) => setDashboardField('downtime', event.target.value)}>
              <option>All</option>
              <option>Planned</option>
              <option>Unplanned</option>
            </select>
          </FormField>
          <FormField label="Status">
            <select className={inputClass} value={dashboardFilter.status} onChange={(event) => setDashboardField('status', event.target.value)}>
              <option>All</option>
              <option>Open</option>
              <option>Closed</option>
              <option>Engineering Investigation</option>
              <option>RCA</option>
            </select>
          </FormField>
          <FormField label="Date">
            <select className={inputClass} value={dashboardFilter.dateMode} onChange={(event) => setDashboardField('dateMode', event.target.value)}>
              <option>All</option>
              <option>Today</option>
              <option>This Week</option>
              <option>This Month</option>
              <option>Custom</option>
            </select>
          </FormField>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="From">
              <input type="date" className={inputClass} value={dashboardFilter.dateFrom} onChange={(event) => setDashboardField('dateFrom', event.target.value)} disabled={dashboardFilter.dateMode !== 'Custom'} />
            </FormField>
            <FormField label="To">
              <input type="date" className={inputClass} value={dashboardFilter.dateTo} onChange={(event) => setDashboardField('dateTo', event.target.value)} disabled={dashboardFilter.dateMode !== 'Custom'} />
            </FormField>
          </div>
        </div>
      </Panel>

      <Panel title="Global Search" icon={Search}>
        <div className="grid gap-3 lg:grid-cols-[360px_1fr]">
          <input className={inputClass} value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Search reference, machine, department, product, batch, reporter, engineer, symptoms, RCA, FMEA, corrective actions" />
          <div className="rounded-md bg-factory-panel p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Searches imported historical records and newly encoded downtime cases.
          </div>
        </div>
        {searchRows.length ? (
          <div className="mt-4 grid gap-2 lg:grid-cols-2">
            {searchRows.map((event) => (
              <Link key={event.downtimeReference} to={`/downtime-case/${event.downtimeReference}`} className="rounded-md border border-factory-line bg-white p-3 transition hover:border-factory-teal dark:border-slate-700 dark:bg-slate-900">
                <div className="font-semibold text-factory-teal dark:text-cyan-300">{event.downtimeReference}</div>
                <div className="mt-1 text-sm text-factory-ink dark:text-white">{event.machine} - {event.department}</div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{event.product || event.productSku} | {event.confirmedCause}</div>
              </Link>
            ))}
          </div>
        ) : null}
      </Panel>

      <div className="rounded-lg border border-factory-line bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr_0.9fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-factory-teal dark:text-cyan-300">Operations Report 2026</p>
            <h2 className="mt-2 text-xl font-semibold text-factory-ink dark:text-white">Executive downtime performance</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Dashboard is calculated from filtered imported historical downtime records and merged local workflow records for RCA, engineering, and repeat-failure status.
            </p>
          </div>
          <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Machine Availability</div>
            <div className="mt-2 text-4xl font-semibold text-factory-ink dark:text-white">{machineAvailability.toFixed(1)}%</div>
            <div className="mt-2 text-sm text-slate-500 dark:text-slate-400">Downtime rate {downtimePercent.toFixed(1)}%</div>
          </div>
          <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Actual Production Hours</div>
            <div className="mt-2 text-4xl font-semibold text-factory-ink dark:text-white">{Math.round(actualProductionHours).toLocaleString()}</div>
            <div className="mt-2 text-sm text-slate-500 dark:text-slate-400">Calculated operating hours after downtime</div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        <ExecutiveKpiCard icon={Gauge} label="Machine Availability %" value={`${machineAvailability.toFixed(1)}%`} note={`Downtime ${downtimePercent.toFixed(1)}% | ${durationText(totalDowntimeMinutes)}`} tone="green" to={buildWorkQueueLink(drillBase)} />
        <ExecutiveKpiCard icon={CalendarClock} label="Planned Downtime" value={formatDuration(plannedDowntimeMinutes).hours} note={formatDuration(plannedDowntimeMinutes).minutes} tone="amber" to={buildWorkQueueLink({ ...drillBase, plannedType: 'Planned' })} />
        <ExecutiveKpiCard icon={AlertCircle} label="Unplanned Downtime" value={formatDuration(unplannedDowntimeMinutes).hours} note={formatDuration(unplannedDowntimeMinutes).minutes} tone="red" to={buildWorkQueueLink({ ...drillBase, plannedType: 'Unplanned' })} />
        <ExecutiveKpiCard icon={Activity} label="Open Downtimes" value={openDowntimes} note="Active workflow cases" tone="red" to={buildWorkQueueLink({ ...drillBase, statusGroup: 'Open' })} />
        <ExecutiveKpiCard icon={ShieldCheck} label="Pending Supervisor Approval" value={pendingSupervisor} note="Submitted for supervisor approval" tone="amber" to={buildWorkQueueLink({ ...drillBase, status: 'Submitted for Supervisor Approval' })} />
        <ExecutiveKpiCard icon={Wrench} label="Engineering Queue" value={engineeringQueue} note="Assigned or under investigation" tone="slate" to={buildWorkQueueLink({ ...drillBase, statusGroup: 'Engineering' })} />
        <ExecutiveKpiCard icon={ListChecks} label="Open RCA" value={openRca} note="RCA required or recommended" tone="amber" to={buildWorkQueueLink({ ...drillBase, rca: 'true' })} />
        <ExecutiveKpiCard icon={CheckCircle2} label="Corrective Actions Due" value={correctiveActionsDue} note="Open or in progress" tone="amber" to={buildWorkQueueLink({ ...drillBase, corrective: 'true' })} />
        <ExecutiveKpiCard icon={History} label="Repeat Failures" value={repeatFailures} note="Repeat failures and machine-profile repeats" tone="red" to={buildWorkQueueLink({ ...drillBase, repeat: 'true' })} />
        <ExecutiveKpiCard icon={Timer} label="Average MTTR" value={`${mttrMinutes} min`} note="Average repair duration" tone="teal" to={buildWorkQueueLink(drillBase)} />
        <ExecutiveKpiCard icon={BarChart3} label="Average MTBF" value={`${mtbfHours}h`} note="Production hours per event" tone="green" to={buildWorkQueueLink(drillBase)} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Daily Operations Summary" icon={ClipboardList}>
          <DetailGrid rows={[
            ['Downtimes', todayEvents.length],
            ['Availability', `${dailyAvailability.toFixed(1)}%`],
            ['Longest Downtime', longestDowntime ? `${longestDowntime.machine} - ${longestDowntime.minutes} min` : 'No downtime today'],
            ['Open RCA', rcaAging.length],
            ['Pending Supervisor Approval', supervisorAging.length],
            ['Pending Engineering', engineeringAging.length],
            ['Corrective Actions Due', correctiveAging.length],
            ['Repeat Failures', filteredAllEvents.filter((event) => event.repeatFailure).length]
          ]} />
        </Panel>
        <Panel title="Notification Center" icon={AlertCircle}>
          <NotificationCenter events={filteredAllEvents} />
        </Panel>
        <Panel title="Aging Dashboards" icon={CalendarClock}>
          <div className="grid gap-3 md:grid-cols-2">
            <AgingList title="Supervisor Approval" events={supervisorAging} emptyText="No supervisor approvals aging." />
            <AgingList title="Engineering Investigation" events={engineeringAging} emptyText="No engineering cases aging." />
            <AgingList title="Open RCA" events={rcaAging} emptyText="No RCA items aging." />
            <AgingList title="Corrective Actions" events={correctiveAging} emptyText="No corrective actions aging." />
          </div>
        </Panel>
        <Panel title="Machine Availability Trend - Weekly" icon={BarChart3}>
          <TrendChart data={weeklyTrend} total={`${machineAvailability.toFixed(1)}% avg`} dateRange={dateRangeLabel} />
        </Panel>
        <Panel title="Machine Availability Trend - Monthly" icon={BarChart3}>
          <TrendChart data={monthlyTrend} total={`${machineAvailability.toFixed(1)}% avg`} dateRange={dateRangeLabel} />
        </Panel>
        <DowntimeTrendWidget title="Planned Downtime Trend" events={dashboardEvents.filter(isPlannedDowntime)} type="Planned" department={dashboardFilter.department} dateRange={dateRangeLabel} />
        <DowntimeTrendWidget title="Unplanned Downtime Trend" events={dashboardEvents.filter((event) => !isPlannedDowntime(event))} type="Unplanned" department={dashboardFilter.department} dateRange={dateRangeLabel} />
        <Panel title="Downtime by Department" icon={Building2}>
          <HorizontalBarChart rows={departmentRows} total={durationText(totalDowntimeMinutes)} dateRange={dateRangeLabel} getLink={(department) => buildWorkQueueLink({ ...drillBase, department })} />
        </Panel>
        <Panel title="Downtime by Responsibility" icon={UsersIcon}>
          <HorizontalBarChart rows={responsibilityRows} total={durationText(totalDowntimeMinutes)} dateRange={dateRangeLabel} getLink={(responsibility) => buildWorkQueueLink({ ...drillBase, search: responsibility })} />
        </Panel>
        <Panel title="Top 10 Machines by Downtime" icon={Wrench}>
          <HorizontalBarChart rows={machineRows} limit={10} total={durationText(totalDowntimeMinutes)} dateRange={dateRangeLabel} getLink={(machine) => {
            const profile = machineProfiles.find((item) => item.name === machine);
            return profile ? `/machines/${profile.slug}` : buildWorkQueueLink({ ...drillBase, machine });
          }} />
        </Panel>
        <Panel title="Repeat Failures" icon={History}>
          <HorizontalBarChart rows={repeatRows} valueFormatter={(value) => `${value} repeat${value === 1 ? '' : 's'}`} total={`${repeatFailures} repeats`} dateRange={dateRangeLabel} getLink={(machine) => {
            const profile = machineProfiles.find((item) => item.name === machine);
            return profile ? `/machines/${profile.slug}` : buildWorkQueueLink({ ...drillBase, machine, repeat: 'true' });
          }} />
        </Panel>
        <Panel title="Top Downtime Causes" icon={AlertCircle}>
          <HorizontalBarChart rows={causeRows} limit={10} total={durationText(totalDowntimeMinutes)} dateRange={dateRangeLabel} getLink={(cause) => buildWorkQueueLink({ ...drillBase, search: cause })} />
        </Panel>
        <Panel title="Department Availability" icon={Gauge}>
          <HorizontalBarChart rows={departmentAvailabilityRows} valueFormatter={(value) => `${value.toFixed(1)}%`} total={`${machineAvailability.toFixed(1)}% avg`} dateRange={dateRangeLabel} getLink={(department) => buildWorkQueueLink({ ...drillBase, department })} />
        </Panel>
        <Panel title="Machine Health Ranking" icon={Activity}>
          <RankingTable columns={['Machine', 'Department', 'Health', 'Downtime MTD', 'Status']} rows={machineHealthRows} />
        </Panel>
        <Panel title="RCA Status" icon={ListChecks}>
          <HorizontalBarChart rows={rcaStatusRows} valueFormatter={(value) => `${value} cases`} total={`${openRca} open RCA`} dateRange={dateRangeLabel} getLink={(status) => buildWorkQueueLink({ ...drillBase, rca: status === 'Closed' ? '' : 'true', statusGroup: status === 'Closed' ? 'Closed' : '' })} />
        </Panel>
        <Panel title="Corrective Action Status" icon={CheckCircle2}>
          <HorizontalBarChart rows={correctiveStatusRows} valueFormatter={(value) => `${value} actions`} total={`${correctiveActionsDue} due`} dateRange={dateRangeLabel} getLink={() => buildWorkQueueLink({ ...drillBase, corrective: 'true' })} />
        </Panel>
        <Panel title="Preventive Maintenance KPI" icon={ShieldCheck}>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm"><span className="font-semibold">PM completion health</span><span>{pmCompletion}%</span></div>
              <div className="mt-2 h-4 rounded bg-factory-panel dark:bg-slate-800"><div className="h-4 rounded bg-factory-green" style={{ width: `${pmCompletion}%` }} /></div>
            </div>
            <DetailGrid rows={[
              ['Open corrective actions', machineProfiles.reduce((total, machine) => total + machine.openCorrectiveActions, 0)],
              ['Overdue corrective actions', machineProfiles.reduce((total, machine) => total + machine.overdueCorrectiveActions, 0)],
              ['High-risk FMEA items', machineProfiles.reduce((total, machine) => total + machine.highRiskFmeaItems, 0)]
            ]} />
          </div>
        </Panel>
        <Panel title="RCA KPI" icon={ListChecks}>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm"><span className="font-semibold">RCA closure / monitoring</span><span>{rcaClosure}%</span></div>
              <div className="mt-2 h-4 rounded bg-factory-panel dark:bg-slate-800"><div className="h-4 rounded bg-factory-teal" style={{ width: `${rcaClosure}%` }} /></div>
            </div>
            <DetailGrid rows={[
              ['Open RCA', openRca],
              ['RCA recommended', filteredAllEvents.filter((event) => event.rcaRecommended).length],
              ['Under investigation', filteredAllEvents.filter((event) => normalizeWorkflowStatus(event.workflowStatus) === 'Engineering Investigation').length]
            ]} />
          </div>
        </Panel>
        <Panel title="AI Insights" icon={Bot}>
          <div className="space-y-3">
            {aiInsights.map((insight) => (
              <div key={insight} className="rounded-md border border-factory-line bg-factory-panel p-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {insight}
              </div>
            ))}
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">
              AI insights are directional and based on imported downtime patterns. Engineering confirmation is still required for root cause decisions.
            </div>
          </div>
        </Panel>
      </div>
    </ShellPage>
  );
}

export function RecordDowntime() {
  const [form, setForm] = useState(initialDowntimeForm);
  const [savedRecords, setSavedRecords] = useState([]);
  const [latestSubmitted, setLatestSubmitted] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});

  const downtimeMinutes = useMemo(
    () => calculateDowntimeMinutes(form.startDateTime, form.endDateTime, form.ongoing),
    [form.startDateTime, form.endDateTime, form.ongoing]
  );

  function updateField(field, value) {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === 'department') {
        next.machine = machinesByDepartment[value][0];
      }
      if (field === 'ongoing' && value) {
        next.endDateTime = '';
      }
      return next;
    });
    setValidationErrors((current) => ({ ...current, [field]: '' }));
  }

  function toggleSymptom(symptom) {
    setForm((current) => ({
      ...current,
      symptoms: current.symptoms.includes(symptom)
        ? current.symptoms.filter((item) => item !== symptom)
        : [...current.symptoms, symptom]
    }));
    setValidationErrors((current) => ({ ...current, otherSymptoms: '' }));
  }

  function updatePerson(index, value) {
    setForm((current) => ({
      ...current,
      personsInvolved: current.personsInvolved.map((person, personIndex) => (personIndex === index ? value : person))
    }));
  }

  function addPerson() {
    setForm((current) => ({ ...current, personsInvolved: [...current.personsInvolved, ''] }));
  }

  function removePerson(index) {
    setForm((current) => ({
      ...current,
      personsInvolved: current.personsInvolved.filter((_, personIndex) => personIndex !== index)
    }));
  }

  function resetForm() {
    setForm(initialDowntimeForm);
    setAiAnalysis(null);
    setLatestSubmitted(null);
    setValidationErrors({});
  }

  function buildRecord(status) {
    const downtimeReference = getNextReference('AFNZ-DT', form.startDateTime);
    const year = getReferenceYear(form.startDateTime);
    const sequence = downtimeReference.slice(-4);
    return {
      ...form,
      personsInvolved: form.personsInvolved.map((person) => person.trim()).filter(Boolean),
      id: `dt-${Date.now()}`,
      downtimeReference,
      investigationReference: `AFNZ-INV-${year}-${sequence}`,
      rcaReference: `AFNZ-RCA-${year}-${sequence}`,
      encodedBy: form.reporterName || demoUsers.operator.name,
      assignedSupervisor: demoUsers.supervisor.name,
      downtimeMinutes,
      workflowStatus: status,
      submittedAt: new Date().toLocaleString(),
      changeHistory: [
        createAuditEntry('Created Downtime', {
          editedBy: form.reporterName || demoUsers.operator.name,
          userRole: 'Operator',
          notes: `Created downtime record ${downtimeReference}.`
        }),
        createAuditEntry(status === 'Draft' ? 'Saved Draft' : 'Submitted for Approval', {
          editedBy: form.reporterName || demoUsers.operator.name,
          userRole: 'Operator',
          field: 'workflowStatus',
          previousValue: '',
          newValue: status
        })
      ]
    };
  }

  function handleSaveDraft() {
    const draft = buildRecord('Draft');
    setSavedRecords((current) => [draft, ...current]);
    appendStoredRecord(storageKeys.downtimeRecords, draft);
    setForm((current) => ({ ...current, workflowStatus: 'Draft' }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const errors = validateDirectDowntime(form, downtimeMinutes);
    setValidationErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }
    const submitted = {
      ...buildRecord('Submitted for Supervisor Approval'),
      workflowStatus: 'Submitted for Supervisor Approval',
    };
    setSavedRecords((current) => [submitted, ...current]);
    appendStoredRecord(storageKeys.downtimeRecords, submitted);
    setLatestSubmitted(submitted);
    setAiAnalysis(null);
    setForm((current) => ({ ...current, workflowStatus: 'Submitted for Supervisor Approval' }));
  }

  function handleGenerateAiAnalysis() {
    if (!latestSubmitted) return;
    const analysis = generateAiAnalysis(latestSubmitted, latestSubmitted.downtimeMinutes);
    setAiAnalysis(analysis);
    updateStoredDowntimeRecord(latestSubmitted.downtimeReference, (record) => ({
      ...record,
      aiStatus: 'Generated',
      aiGenerated: true,
      aiAnalysis: analysis,
      changeHistory: [
        ...(record.changeHistory || []),
        createAuditEntry('AI analysis generation', {
          editedBy: demoUsers.engineer.name,
          userRole: 'System',
          notes: `AI preliminary analysis stored against ${latestSubmitted.downtimeReference}.`
        })
      ]
    }));
    setSavedRecords((current) =>
      current.map((record) =>
        record.id === latestSubmitted.id ? { ...record, aiStatus: 'Generated', aiGenerated: true, aiAnalysis: analysis } : record
      )
    );
    setLatestSubmitted((current) => ({ ...current, aiStatus: 'Generated', aiGenerated: true, aiAnalysis: analysis }));
  }

  const currentMachines = machinesByDepartment[form.department];

  return (
    <ShellPage title="Record Downtime" eyebrow="Operator reporting and preliminary analysis">
      <form onSubmit={handleSubmit} className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Panel title="Operator Downtime Report" icon={ClipboardList}>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <FormField label="Reporter name" required error={validationErrors.reporterName}>
                <input className={inputClass} value={form.reporterName} onChange={(event) => updateField('reporterName', event.target.value)} placeholder="Reporter name" required />
              </FormField>
              <FormField label="Affected Department" required error={validationErrors.department}>
                <select className={inputClass} value={form.department} onChange={(event) => updateField('department', event.target.value)} required>
                  {departmentOptions.map((option) => <option key={option}>{option}</option>)}
                </select>
              </FormField>
              <FormField label="Machine" required help="Machine list filters by affected department." error={validationErrors.machine}>
                <select className={inputClass} value={form.machine} onChange={(event) => updateField('machine', event.target.value)} required>
                  {currentMachines.map((option) => <option key={option}>{option}</option>)}
                </select>
              </FormField>
              <FormField label="Production Line">
                <select className={inputClass} value={form.productionLine} onChange={(event) => updateField('productionLine', event.target.value)}>
                  {productionLineOptions.map((option) => <option key={option}>{option}</option>)}
                </select>
              </FormField>
              <FormField label="Shift">
                <select className={inputClass} value={form.shift} onChange={(event) => updateField('shift', event.target.value)}>
                  {shiftOptions.map((option) => <option key={option}>{option}</option>)}
                </select>
              </FormField>
              <FormField label="Planned or Unplanned" required error={validationErrors.plannedType}>
                <select className={inputClass} value={form.plannedType} onChange={(event) => updateField('plannedType', event.target.value)} required>
                  <option>Unplanned</option>
                  <option>Planned</option>
                </select>
              </FormField>
              <FormField label="Product / SKU" required error={validationErrors.productSku}>
                <input className={inputClass} value={form.productSku} onChange={(event) => updateField('productSku', event.target.value)} placeholder="AFNZ SKU" />
              </FormField>
              <FormField label="Batch number">
                <input className={inputClass} value={form.batchNumber} onChange={(event) => updateField('batchNumber', event.target.value)} placeholder="Batch number" />
              </FormField>
              <FormField label="Initial Responsibility Category" required help="Choose Unknown / To Be Investigated if unsure." error={validationErrors.initialResponsibilityCategory}>
                <select className={inputClass} value={form.initialResponsibilityCategory} onChange={(event) => updateField('initialResponsibilityCategory', event.target.value)} required>
                  {responsibilityOptions.map((option) => <option key={option}>{option}</option>)}
                </select>
              </FormField>
              <FormField label="Severity">
                <select className={inputClass} value={form.severity} onChange={(event) => updateField('severity', event.target.value)}>
                  {severityOptions.map((option) => <option key={option}>{option}</option>)}
                </select>
              </FormField>
              <FormField label="Downtime start date and time" required error={validationErrors.startDateTime}>
                <input type="datetime-local" className={inputClass} value={form.startDateTime} onChange={(event) => updateField('startDateTime', event.target.value)} required />
              </FormField>
              <FormField label="Downtime end date and time" required={!form.ongoing} error={validationErrors.endDateTime}>
                <input type="datetime-local" className={`${inputClass} disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-slate-800`} value={form.endDateTime} onChange={(event) => updateField('endDateTime', event.target.value)} disabled={form.ongoing} required={!form.ongoing} />
              </FormField>
              <FormField label="Automatically calculated downtime minutes" required error={validationErrors.duration}>
                <input className={`${inputClass} bg-factory-panel font-semibold dark:bg-slate-800`} value={downtimeMinutes} readOnly />
              </FormField>
              <label className="flex items-center gap-3 rounded-md border border-factory-line bg-factory-panel px-3 py-3 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800">
                <input type="checkbox" checked={form.ongoing} onChange={(event) => updateField('ongoing', event.target.checked)} />
                <span>Ongoing downtime</span>
              </label>
            </div>
          </Panel>

          <Panel title="Guided Operator Details" icon={FileText}>
            <div className="grid gap-4 lg:grid-cols-2">
              <FormField label="What happened" required help="Describe the downtime event in operator language." error={validationErrors.whatHappened}>
                <textarea className={`${inputClass} min-h-28 resize-y`} value={form.whatHappened} onChange={(event) => updateField('whatHappened', event.target.value)} placeholder="Example: Machine stopped during production after product began backing up." required />
              </FormField>
              <FormField label="What was observed" required help="Record visible, audible, or process observations." error={validationErrors.whatWasObserved}>
                <textarea className={`${inputClass} min-h-28 resize-y`} value={form.whatWasObserved} onChange={(event) => updateField('whatWasObserved', event.target.value)} placeholder="Example: Unusual noise, product build-up, alarm flashing, belt not moving." required />
              </FormField>
              <FormField label="Alarm or fault code">
                <input className={inputClass} value={form.alarmCode} onChange={(event) => updateField('alarmCode', event.target.value)} placeholder="Optional" />
              </FormField>
              <FormField label="Machine condition before failure">
                <input className={inputClass} value={form.machineStatusBeforeFailure} onChange={(event) => updateField('machineStatusBeforeFailure', event.target.value)} placeholder="Running, starting up, changeover, cleaning, idle" />
              </FormField>
              <FormField label="Immediate action taken" required error={validationErrors.immediateActionTaken}>
                <textarea className={`${inputClass} min-h-28 resize-y`} value={form.immediateActionTaken} onChange={(event) => updateField('immediateActionTaken', event.target.value)} placeholder="What did the operator or team do immediately?" required />
              </FormField>
              <FormField label="Result after immediate action">
                <textarea className={`${inputClass} min-h-28 resize-y`} value={form.resultAfterImmediateAction} onChange={(event) => updateField('resultAfterImmediateAction', event.target.value)} placeholder="Did the machine restart, remain stopped, or need escalation?" />
              </FormField>
              <FormField label="Persons involved" required error={validationErrors.personsInvolved}>
                <div className="space-y-2">
                  {form.personsInvolved.map((person, index) => (
                    <div key={index} className="flex gap-2">
                      <input className={inputClass} value={person} onChange={(event) => updatePerson(index, event.target.value)} placeholder="Person name" required={index === 0} />
                      {form.personsInvolved.length > 1 ? (
                        <button type="button" onClick={() => removePerson(index)} className="rounded-md border border-factory-line px-3 text-slate-500 dark:border-slate-700" aria-label="Remove person">
                          -
                        </button>
                      ) : null}
                    </div>
                  ))}
                  <button type="button" onClick={addPerson} className="rounded-md border border-factory-line px-3 py-2 text-sm font-semibold text-factory-teal dark:border-slate-700 dark:text-cyan-300">
                    Add Person
                  </button>
                </div>
              </FormField>
              <FormField label="Production impact" required error={validationErrors.productionImpact}>
                <input className={inputClass} value={form.productionImpact} onChange={(event) => updateField('productionImpact', event.target.value)} placeholder="Lost units, hold product, affected batch, line delay" required />
              </FormField>
              <FormField label="Photo or video attachments" span="lg:col-span-2">
                <input type="file" multiple accept="image/*,video/*" className={inputClass} onChange={(event) => updateField('attachments', Array.from(event.target.files).map((file) => file.name))} />
                {form.attachments.length ? <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{form.attachments.join(', ')}</p> : null}
              </FormField>
              <FormField label="Additional comments" span="lg:col-span-2">
                <textarea className={`${inputClass} min-h-24 resize-y`} value={form.additionalComments} onChange={(event) => updateField('additionalComments', event.target.value)} placeholder="Any other context that may help Engineering or QA." />
              </FormField>
            </div>
          </Panel>

          <Panel title="Machine Symptoms" icon={AlertCircle}>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {symptomOptions.map((symptom) => (
                <label key={symptom} className="flex items-center gap-2 rounded-md border border-factory-line px-3 py-2 text-sm dark:border-slate-700">
                  <input type="checkbox" checked={form.symptoms.includes(symptom)} onChange={() => toggleSymptom(symptom)} />
                  <span>{symptom}</span>
                </label>
              ))}
            </div>
            <FormField label="Other Symptoms / Additional Observations" required={form.symptoms.includes('Other')} error={validationErrors.otherSymptoms}>
              <textarea className={`${inputClass} min-h-24 resize-y`} value={form.otherSymptoms} onChange={(event) => updateField('otherSymptoms', event.target.value)} placeholder="Add extra symptoms or observations that are not covered by the checklist." />
            </FormField>
          </Panel>

          {latestSubmitted && ['Engineering Investigation', 'AI Analysis', 'RCA In Progress', 'RCA'].includes(normalizeWorkflowStatus(latestSubmitted.workflowStatus)) ? (
            <Panel title="Engineering Investigation" icon={Wrench} action={<span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">Read-only for operators</span>}>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {[
                  ['Assigned Engineering investigator', engineeringDemo.investigator],
                  ['Mechanical findings', engineeringDemo.mechanicalFindings],
                  ['Electrical findings', engineeringDemo.electricalFindings],
                  ['Controls findings', engineeringDemo.controlsFindings],
                  ['Inspection performed', engineeringDemo.inspectionPerformed],
                  ['Parts replaced', engineeringDemo.partsReplaced],
                  ['Adjustment performed', engineeringDemo.adjustmentPerformed],
                  ['Temporary repair', engineeringDemo.temporaryRepair],
                  ['Confirmed direct cause', engineeringDemo.confirmedDirectCause],
                  ['Contributing causes', engineeringDemo.contributingCauses],
                  ['Permanent corrective action', engineeringDemo.permanentCorrectiveAction],
                  ['Preventive action', engineeringDemo.preventiveAction],
                  ['Investigation completion date', engineeringDemo.completionDate || 'Pending'],
                  ['Attachments', engineeringDemo.attachments],
                  ['RCA required', engineeringDemo.rcaRequired],
                  ['Engineering approval', engineeringDemo.approval]
                ].map(([label, value]) => (
                  <FormField key={label} label={label}>
                    <input className={`${inputClass} cursor-not-allowed bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400`} value={value} readOnly disabled />
                  </FormField>
                ))}
              </div>
            </Panel>
          ) : latestSubmitted ? (
            <Panel title="Engineering Investigation Locked" icon={Wrench}>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Engineering cannot begin the formal investigation until a Production Supervisor approves this operator report and assigns it to Engineering.
              </p>
            </Panel>
          ) : null}
        </div>

        <aside className="space-y-5">
          <Panel title="Workflow Summary" icon={Timer}>
            <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
              <div className="text-sm font-medium text-slate-500 dark:text-slate-400">Downtime Minutes</div>
              <div className="mt-1 text-4xl font-semibold text-factory-ink dark:text-white">{downtimeMinutes}</div>
              <div className="text-sm text-slate-500 dark:text-slate-400">{form.ongoing ? 'ongoing event' : 'calculated from start and end'}</div>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3"><span className="text-slate-500 dark:text-slate-400">Status</span><strong className="text-right">{form.workflowStatus}</strong></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500 dark:text-slate-400">Machine</span><strong className="text-right">{form.machine}</strong></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500 dark:text-slate-400">Category</span><strong className="text-right">{form.initialResponsibilityCategory}</strong></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500 dark:text-slate-400">Severity</span><SeverityBadge severity={form.severity} /></div>
            </div>
          </Panel>

          <Panel title="Workflow Statuses" icon={ListChecks}>
            <div className="space-y-2">
              {workflowStatuses.map((status) => (
                <div key={status} className={`rounded-md px-3 py-2 text-sm ${status === form.workflowStatus ? 'bg-factory-teal text-white' : 'bg-factory-panel text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                  {status}
                </div>
              ))}
            </div>
          </Panel>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            <button type="button" onClick={handleSaveDraft} className="rounded-md border border-factory-teal bg-white px-4 py-3 text-sm font-semibold text-factory-teal shadow-sm transition hover:bg-cyan-50 dark:bg-slate-900 dark:hover:bg-slate-800">Save as Draft</button>
            <button type="submit" className="rounded-md bg-factory-teal px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0f6268]">Submit Downtime</button>
            <button type="button" onClick={resetForm} className="rounded-md border border-factory-line bg-white px-4 py-3 text-sm font-semibold text-factory-steel shadow-sm transition hover:bg-factory-panel dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">Cancel</button>
          </div>

          <button type="button" disabled={!latestSubmitted} onClick={handleGenerateAiAnalysis} className="w-full rounded-md bg-factory-ink px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
            Generate AI Analysis
          </button>
        </aside>
      </form>

      <Panel title="AI Preliminary Analysis" icon={Bot}>
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">
          AI-generated analysis is preliminary and must not be treated as a confirmed root cause. Final findings must be reviewed and approved by Engineering or the responsible department.
        </div>
        {!aiAnalysis ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Submit the downtime event, then generate AI analysis from the reported facts and local historical demo data.</p>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
              <h3 className="font-semibold">Incident summary</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{aiAnalysis.incidentSummary}</p>
            </div>
            <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
              <h3 className="font-semibold">Reported facts</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-400">{aiAnalysis.reportedFacts.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
            <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800 xl:col-span-2">
              <h3 className="font-semibold">Possible causes</h3>
              <div className="mt-3 grid gap-3 lg:grid-cols-3">
                {aiAnalysis.possibleCauses.map((cause) => (
                  <div key={cause.cause} className="rounded-md border border-factory-line bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                    <div className="font-semibold">{cause.cause}</div>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400"><strong>Why relevant:</strong> {cause.relevance}</p>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400"><strong>Support:</strong> {cause.support}</p>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400"><strong>Rule out:</strong> {cause.ruleOut}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
              <h3 className="font-semibold">Recommended Engineering checks</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-400">{aiAnalysis.recommendedEngineeringChecks.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
            <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
              <h3 className="font-semibold">Similar historical incidents</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-400">{aiAnalysis.similarHistoricalIncidents.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
            <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
              <h3 className="font-semibold">Risk review</h3>
              <div className="mt-2 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <p><strong>Safety risk:</strong> {aiAnalysis.risks.safety}</p>
                <p><strong>Food safety risk:</strong> {aiAnalysis.risks.foodSafety}</p>
                <p><strong>Product quality risk:</strong> {aiAnalysis.risks.productQuality}</p>
                <p><strong>Equipment damage risk:</strong> {aiAnalysis.risks.equipmentDamage}</p>
              </div>
            </div>
            <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
              <h3 className="font-semibold">RCA and confidence</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400"><strong>RCA recommendation:</strong> {aiAnalysis.rcaRecommendation}</p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400"><strong>Confidence level:</strong> {aiAnalysis.confidenceLevel}</p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400"><strong>Missing information required:</strong> {aiAnalysis.missingInformation.length ? aiAnalysis.missingInformation.join(', ') : 'None identified from the entered fields.'}</p>
            </div>
          </div>
        )}
      </Panel>

      <Panel title="Submitted This Session" icon={History}>
        {savedRecords.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No downtime records saved in local state yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-factory-line text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  <th className="py-3 pr-3">Reference</th>
                  <th className="py-3 pr-3">Machine</th>
                  <th className="py-3 pr-3">Department</th>
                  <th className="py-3 pr-3">Initial Category</th>
                  <th className="py-3 pr-3">Minutes</th>
                  <th className="py-3 pr-3">Severity</th>
                  <th className="py-3 pr-3">Reporter</th>
                  <th className="py-3 pr-3">Workflow</th>
                </tr>
              </thead>
              <tbody>
                {savedRecords.map((record) => (
                  <tr key={record.id} className="border-b border-factory-line dark:border-slate-700">
                    <td className="py-3 pr-3 font-semibold text-factory-teal dark:text-cyan-300">{record.downtimeReference}</td>
                    <td className="py-3 pr-3 font-semibold text-factory-ink dark:text-white">{record.machine}</td>
                    <td className="py-3 pr-3">{record.department}</td>
                    <td className="py-3 pr-3">{record.initialResponsibilityCategory}</td>
                    <td className="py-3 pr-3">{record.downtimeMinutes}</td>
                    <td className="py-3 pr-3"><SeverityBadge severity={record.severity} /></td>
                    <td className="py-3 pr-3">{record.reporterName}</td>
                    <td className="py-3 pr-3">{record.workflowStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </ShellPage>
  );
}

export function DowntimeHistory() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    dateFrom: searchParams.get('dateFrom') || '',
    dateTo: searchParams.get('dateTo') || '',
    department: searchParams.get('department') || '',
    machine: searchParams.get('machine') || '',
    responsibility: searchParams.get('responsibility') || '',
    status: searchParams.get('status') || '',
    plannedType: searchParams.get('plannedType') || '',
    sortMode: 'Default priority'
  });
  const statusGroup = searchParams.get('statusGroup') || '';
  const rcaOnly = searchParams.get('rca') === 'true';
  const repeatOnly = searchParams.get('repeat') === 'true';
  const correctiveOnly = searchParams.get('corrective') === 'true';

  const workQueueEvents = getCombinedWorkQueueEvents();
  const machineOptions = Array.from(new Set(workQueueEvents.map((event) => event.machine))).sort();

  function setFilter(field, value) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  const filteredEvents = workQueueEvents.filter((event) => {
    const searchable = [
      event.date,
      event.downtimeReference,
      event.department,
      event.machine,
      event.product,
      event.plannedType,
      event.initialResponsibilityCategory,
      event.reporter,
      event.assignedInvestigator,
      event.workflowStatus,
      event.aiStatus,
      event.rcaRequired,
      event.confirmedCause,
      event.correctiveAction,
      event.rcaReference,
      event.fmeaLink,
      event.symptoms?.join(' ')
    ].join(' ').toLowerCase();
    const statusGroupMatch =
      !statusGroup ||
      (statusGroup === 'Open' && normalizeWorkflowStatus(event.workflowStatus) !== 'Closed' && event.workflowStatus !== 'Historical Record') ||
      (statusGroup === 'Closed' && normalizeWorkflowStatus(event.workflowStatus) === 'Closed') ||
      (statusGroup === 'Engineering' && normalizeWorkflowStatus(event.workflowStatus) === 'Engineering Investigation');

    return (
      searchable.includes(filters.search.toLowerCase()) &&
      (!filters.dateFrom || event.date >= filters.dateFrom) &&
      (!filters.dateTo || event.date <= filters.dateTo) &&
      (!filters.department || event.department === filters.department) &&
      (!filters.machine || event.machine === filters.machine) &&
      (!filters.responsibility || event.initialResponsibilityCategory === filters.responsibility) &&
      (!filters.status || normalizeWorkflowStatus(event.workflowStatus) === filters.status) &&
      (!filters.plannedType || event.plannedType === filters.plannedType) &&
      statusGroupMatch &&
      (!rcaOnly || event.rcaRequired === 'Yes' || event.rcaRecommended) &&
      (!repeatOnly || event.repeatFailure) &&
      (!correctiveOnly || event.correctiveActionOpen || normalizeWorkflowStatus(event.workflowStatus) === 'RCA In Progress')
    );
  });
  const sortedEvents = sortWorkQueueEvents(filteredEvents, filters.sortMode);

  return (
    <ShellPage title="Work Queue" eyebrow="Searchable event register">
      <Panel title="Search and Filters" icon={History}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <input className={inputClass} value={filters.search} onChange={(event) => setFilter('search', event.target.value)} placeholder="Search downtime records" />
          <input type="date" className={inputClass} value={filters.dateFrom} onChange={(event) => setFilter('dateFrom', event.target.value)} />
          <input type="date" className={inputClass} value={filters.dateTo} onChange={(event) => setFilter('dateTo', event.target.value)} />
          <select className={inputClass} value={filters.department} onChange={(event) => setFilter('department', event.target.value)}>
            <option value="">All Departments</option>
            {departmentOptions.map((department) => <option key={department}>{department}</option>)}
          </select>
          <select className={inputClass} value={filters.machine} onChange={(event) => setFilter('machine', event.target.value)}>
            <option value="">All Machines</option>
            {machineOptions.map((machine) => <option key={machine}>{machine}</option>)}
          </select>
          <select className={inputClass} value={filters.responsibility} onChange={(event) => setFilter('responsibility', event.target.value)}>
            <option value="">All Responsibility Categories</option>
            {responsibilityOptions.map((category) => <option key={category}>{category}</option>)}
          </select>
          <select className={inputClass} value={filters.status} onChange={(event) => setFilter('status', event.target.value)}>
            <option value="">All Statuses</option>
            {workflowStatuses.map((status) => <option key={status}>{status}</option>)}
          </select>
          <select className={inputClass} value={filters.plannedType} onChange={(event) => setFilter('plannedType', event.target.value)}>
            <option value="">Planned and Unplanned</option>
            <option>Planned</option>
            <option>Unplanned</option>
          </select>
          <select className={inputClass} value={filters.sortMode} onChange={(event) => setFilter('sortMode', event.target.value)}>
            <option>Default priority</option>
            <option>Newest first</option>
            <option>Oldest first</option>
            <option>Longest duration</option>
            <option>Highest priority</option>
            <option>Status</option>
            <option>Department</option>
            <option>Machine</option>
          </select>
        </div>
      </Panel>

      <Panel title="Downtime Records" icon={History}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1240px] text-left text-sm">
            <thead>
              <tr className="border-b border-factory-line text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <th className="py-3 pr-3">Date</th>
                <th className="py-3 pr-3">Downtime Reference</th>
                <th className="py-3 pr-3">Department</th>
                <th className="py-3 pr-3">Machine</th>
                <th className="py-3 pr-3">Product</th>
                <th className="py-3 pr-3">Planned or Unplanned</th>
                <th className="py-3 pr-3">Initial Responsibility Category</th>
                <th className="py-3 pr-3">Duration</th>
                <th className="py-3 pr-3">Reporter</th>
                <th className="py-3 pr-3">Assigned Investigator</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 pr-3">AI Analysis Status</th>
                <th className="py-3 pr-3">RCA Required</th>
                <th className="py-3 pr-3">Source</th>
                <th className="py-3 pr-3">Import Flags</th>
                <th className="py-3 pr-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {sortedEvents.map((event) => (
                <tr
                  key={event.downtimeReference || event.id}
                  onClick={() => navigate(`/downtime-case/${event.downtimeReference}`)}
                  className="cursor-pointer border-b border-factory-line transition hover:bg-factory-panel dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <td className="py-3 pr-3">{event.date}</td>
                  <td className="py-3 pr-3">
                    <Link onClick={(clickEvent) => clickEvent.stopPropagation()} to={`/downtime-case/${event.downtimeReference}`} className="font-semibold text-factory-teal hover:underline dark:text-cyan-300">
                      {event.downtimeReference}
                    </Link>
                  </td>
                  <td className="py-3 pr-3">{event.department}</td>
                  <td className="py-3 pr-3 font-semibold text-factory-ink dark:text-white">{event.machine}</td>
                  <td className="py-3 pr-3">{event.product}</td>
                  <td className="py-3 pr-3">{event.plannedType}</td>
                  <td className="py-3 pr-3">{event.initialResponsibilityCategory}</td>
                  <td className="py-3 pr-3">{event.minutes} min</td>
                  <td className="py-3 pr-3">{event.reporter}</td>
                  <td className="py-3 pr-3">{event.assignedInvestigator}</td>
                  <td className="py-3 pr-3">{event.workflowStatus}</td>
                  <td className="py-3 pr-3">{event.aiStatus}</td>
                  <td className="py-3 pr-3">{event.rcaRequired}</td>
                  <td className="py-3 pr-3">{event.source || 'Application Entry'}</td>
                  <td className="py-3 pr-3">{event.validationFlags?.join(', ') || 'None'}</td>
                  <td className="py-3 pr-3">
                    <Link onClick={(clickEvent) => clickEvent.stopPropagation()} to={`/downtime-case/${event.downtimeReference}`} className="rounded-md border border-factory-line px-3 py-1.5 text-xs font-semibold text-factory-teal hover:bg-cyan-50 dark:border-slate-700 dark:text-cyan-300 dark:hover:bg-slate-800">
                      View Case
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

    </ShellPage>
  );
}

function DetailGrid({ rows }) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {rows.map(([label, value]) => (
        <div key={label} className="rounded-md bg-factory-panel p-3 dark:bg-slate-800">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
          <div className="mt-1 text-sm font-semibold text-factory-ink dark:text-white">{Array.isArray(value) ? value.join(', ') : value || 'Not available'}</div>
        </div>
      ))}
    </div>
  );
}

function getSimpleChangeEntries(record) {
  return (record.changeHistory || []).filter((entry) =>
    entry.field &&
    entry.field !== 'workflowStatus' &&
    String(entry.previousValue ?? '') !== String(entry.newValue ?? '')
  );
}

function SimpleChangeHistory({ record }) {
  const changes = getSimpleChangeEntries(record);
  if (!changes.length) {
    return <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">No changes have been made to this record.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead>
          <tr className="border-b border-factory-line text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
            <th className="py-3 pr-3">Date and Time</th>
            <th className="py-3 pr-3">Updated By</th>
            <th className="py-3 pr-3">User Role</th>
            <th className="py-3 pr-3">Change</th>
            <th className="py-3 pr-3">Note</th>
          </tr>
        </thead>
        <tbody>
          {changes.map((entry) => (
            <tr key={entry.id} className="border-b border-factory-line dark:border-slate-700">
              <td className="py-3 pr-3">{entry.dateTime}</td>
              <td className="py-3 pr-3 font-semibold text-factory-ink dark:text-white">{entry.editedBy}</td>
              <td className="py-3 pr-3">{entry.userRole}</td>
              <td className="py-3 pr-3">
                Changed {entry.field} from <strong>{entry.previousValue || 'blank'}</strong> to <strong>{entry.newValue || 'blank'}</strong>
              </td>
              <td className="py-3 pr-3">{entry.reason || entry.notes || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DowntimeEditPanel({ record, onRecordUpdate }) {
  const editable = editableOperatorStatuses.includes(normalizeWorkflowStatus(record.workflowStatus));
  const [draft, setDraft] = useState({
    machine: record.machine || '',
    department: record.department || 'Production',
    initialResponsibilityCategory: record.initialResponsibilityCategory || 'Unknown / To Be Investigated',
    startDateTime: record.startDateTime || '',
    endDateTime: record.endDateTime || '',
    product: record.product || record.productSku || '',
    batchNumber: record.batchNumber || '',
    whatHappened: record.whatHappened || record.description || '',
    note: '',
    updatedBy: record.reporter || record.reporterName || 'Maria Santos',
    userRole: 'Operator'
  });

  if (!editable) {
    return (
      <div className="rounded-md border border-factory-line bg-factory-panel p-3 text-sm dark:border-slate-700 dark:bg-slate-800">
        Original downtime-entry fields are locked after Supervisor Approval.
      </div>
    );
  }

  function updateDraft(field, value) {
    setDraft((current) => {
      const next = { ...current, [field]: value };
      if (field === 'department') next.machine = machinesByDepartment[value]?.[0] || '';
      return next;
    });
  }

  function saveChanges() {
    const fieldMap = [
      ['machine', 'Machine'],
      ['department', 'Department'],
      ['initialResponsibilityCategory', 'Responsibility'],
      ['startDateTime', 'Start Time'],
      ['endDateTime', 'End Time'],
      ['product', 'Product / SKU'],
      ['batchNumber', 'Batch Number'],
      ['whatHappened', 'Description']
    ];
    const updates = {
      machine: draft.machine,
      department: draft.department,
      initialResponsibilityCategory: draft.initialResponsibilityCategory,
      startDateTime: draft.startDateTime,
      endDateTime: draft.endDateTime,
      product: draft.product,
      productSku: draft.product,
      batchNumber: draft.batchNumber,
      whatHappened: draft.whatHappened,
      description: draft.whatHappened
    };
    const changes = fieldMap
      .map(([field, label]) => ({
        field: label,
        previousValue: record[field] ?? (field === 'product' ? record.productSku : ''),
        newValue: draft[field] ?? ''
      }))
      .filter((change) => String(change.previousValue || '') !== String(change.newValue || ''));

    if (!changes.length) return;

    const changeHistory = [
      ...(record.changeHistory || []),
      ...changes.map((change) => createAuditEntry(`Changed ${change.field}`, {
        editedBy: draft.updatedBy,
        userRole: draft.userRole,
        field: change.field,
        previousValue: change.previousValue,
        newValue: change.newValue,
        reason: draft.note
      }))
    ];
    const updatedRecord = { ...record, ...updates, changeHistory };
    updateStoredDowntimeRecord(record.downtimeReference, () => updatedRecord);
    onRecordUpdate(updatedRecord);
    setDraft((current) => ({ ...current, note: '' }));
  }

  const currentMachines = machinesByDepartment[draft.department] || [];

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-factory-line bg-factory-panel p-3 text-sm dark:border-slate-700 dark:bg-slate-800">
        The original operator and supervisor may edit this record while it is Draft, Pending Supervisor Approval, or Returned for Clarification.
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <FormField label="Updated by">
          <input className={inputClass} value={draft.updatedBy} onChange={(event) => updateDraft('updatedBy', event.target.value)} />
        </FormField>
        <FormField label="User role">
          <select className={inputClass} value={draft.userRole} onChange={(event) => updateDraft('userRole', event.target.value)}>
            <option>Operator</option>
            <option>Supervisor</option>
          </select>
        </FormField>
        <FormField label="Department">
          <select className={inputClass} value={draft.department} onChange={(event) => updateDraft('department', event.target.value)}>
            {departmentOptions.map((department) => <option key={department}>{department}</option>)}
          </select>
        </FormField>
        <FormField label="Machine">
          <select className={inputClass} value={draft.machine} onChange={(event) => updateDraft('machine', event.target.value)}>
            {currentMachines.map((machine) => <option key={machine}>{machine}</option>)}
          </select>
        </FormField>
        <FormField label="Responsibility">
          <select className={inputClass} value={draft.initialResponsibilityCategory} onChange={(event) => updateDraft('initialResponsibilityCategory', event.target.value)}>
            {responsibilityOptions.map((option) => <option key={option}>{option}</option>)}
          </select>
        </FormField>
        <FormField label="Product / SKU">
          <input className={inputClass} value={draft.product} onChange={(event) => updateDraft('product', event.target.value)} />
        </FormField>
        <FormField label="Batch Number">
          <input className={inputClass} value={draft.batchNumber} onChange={(event) => updateDraft('batchNumber', event.target.value)} />
        </FormField>
        <FormField label="Start Time">
          <input type="datetime-local" className={inputClass} value={draft.startDateTime} onChange={(event) => updateDraft('startDateTime', event.target.value)} />
        </FormField>
        <FormField label="End Time">
          <input type="datetime-local" className={inputClass} value={draft.endDateTime} onChange={(event) => updateDraft('endDateTime', event.target.value)} />
        </FormField>
        <FormField label="Description" span="xl:col-span-3">
          <textarea className={`${inputClass} min-h-24 resize-y`} value={draft.whatHappened} onChange={(event) => updateDraft('whatHappened', event.target.value)} />
        </FormField>
        <FormField label="Correction note" span="xl:col-span-3" help="Optional supervisor note for corrections.">
          <input className={inputClass} value={draft.note} onChange={(event) => updateDraft('note', event.target.value)} placeholder="Example: Verified against production log." />
        </FormField>
      </div>
      <button type="button" onClick={saveChanges} className="rounded-md bg-factory-teal px-4 py-2.5 text-sm font-semibold text-white">
        Save Changes
      </button>
    </div>
  );
}

function WorkflowStatusCards({ record }) {
  const meta = getStatusMeta(record.workflowStatus);
  const changeCount = getSimpleChangeEntries(record).length;
  const lastAudit = record.changeHistory?.[record.changeHistory.length - 1];
  const tones = {
    slate: 'border-l-slate-500',
    amber: 'border-l-factory-amber',
    teal: 'border-l-factory-teal',
    red: 'border-l-factory-red',
    green: 'border-l-factory-green'
  };

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
      {[
        ['Document No.', record.downtimeReference],
        ['Status', meta.label],
        ['Waiting For', meta.waitingFor],
        ['Changes', changeCount],
        ['Last Edited', `${lastAudit?.editedBy || record.reporter || record.reporterName || 'Not available'} | ${lastAudit?.dateTime || record.date || 'Not available'}`]
      ].map(([label, value]) => (
        <div key={label} className={`rounded-md border border-l-4 border-factory-line bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900 ${label === 'Status' ? tones[meta.tone] : 'border-l-factory-teal'}`}>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
          <div className="mt-1 text-sm font-semibold text-factory-ink dark:text-white">{value}</div>
        </div>
      ))}
    </div>
  );
}

function AiAnalysisPanel({ record }) {
  const confidence = getAiConfidence(record);
  if (!record.aiAnalysis) {
    return (
      <div className="space-y-4">
        <DetailGrid rows={[
          ['AI Confidence %', `${confidence.confidence}%`],
          ['Number of similar incidents', confidence.similarCount],
          ['Most similar historical case', confidence.mostSimilarCase],
          ['Most similar machine', confidence.mostSimilarMachine]
        ]} />
        <p className="text-sm text-slate-500 dark:text-slate-400">
          No saved AI preliminary analysis has been generated for {record.downtimeReference}. AI results must stay attached to this downtime case reference.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800 xl:col-span-2">
        <h3 className="font-semibold">AI Confidence</h3>
        <DetailGrid rows={[
          ['Confidence %', `${record.aiAnalysis.confidencePercent || confidence.confidence}%`],
          ['Number of similar incidents', record.aiAnalysis.similarIncidentCount ?? confidence.similarCount],
          ['Most similar historical case', record.aiAnalysis.mostSimilarHistoricalCase || confidence.mostSimilarCase],
          ['Most similar machine', record.aiAnalysis.mostSimilarMachine || confidence.mostSimilarMachine]
        ]} />
      </div>
      <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
        <h3 className="font-semibold">Incident summary</h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{record.aiAnalysis.incidentSummary}</p>
      </div>
      <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
        <h3 className="font-semibold">Reported facts</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-400">
          {(record.aiAnalysis.reportedFacts || []).map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
      <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800 xl:col-span-2">
        <h3 className="font-semibold">Possible causes</h3>
        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          {(record.aiAnalysis.possibleCauses || []).map((cause) => (
            <div key={cause.cause} className="rounded-md border border-factory-line bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
              <div className="font-semibold">{cause.cause}</div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400"><strong>Why relevant:</strong> {cause.relevance}</p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400"><strong>Support:</strong> {cause.support}</p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400"><strong>Rule out:</strong> {cause.ruleOut}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
        <h3 className="font-semibold">Recommended Engineering checks</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-400">
          {(record.aiAnalysis.recommendedEngineeringChecks || []).map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
      <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800">
        <h3 className="font-semibold">Similar historical incidents</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-400">
          {(record.aiAnalysis.similarHistoricalIncidents || []).map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
      <div className="rounded-md bg-factory-panel p-4 dark:bg-slate-800 xl:col-span-2">
        <h3 className="font-semibold">FMEA recommendation</h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{record.aiAnalysis.fmeaRecommendation || 'Review FMEA if repeat failure is confirmed.'}</p>
      </div>
    </div>
  );
}

function EngineeringInvestigationPanel({ record, onRecordUpdate }) {
  const [form, setForm] = useState({
    problemStatement: record.problemStatement || record.whatHappened || record.description || '',
    investigationNotes: record.investigationNotes || '',
    evidence: record.evidence || '',
    findings: record.findings || '',
    preliminaryCause: record.preliminaryCause || '',
    rcaRequired: record.rcaRequired === 'Yes' ? 'Yes' : record.rcaRequired === 'No' ? 'No' : '',
    attachmentNames: record.engineeringAttachments || []
  });

  const saveInvestigation = (closeWithoutRca = false) => {
    const rcaRequired = form.rcaRequired;
    const workflowStatus = closeWithoutRca
      ? 'Closed'
      : rcaRequired === 'Yes'
        ? 'RCA In Progress'
        : 'Engineering Investigation';
    const updates = {
      ...form,
      rcaRequired,
      workflowStatus,
      rcaReference: rcaRequired === 'Yes' ? record.rcaReference : '',
      engineeringAttachments: form.attachmentNames,
      changeHistory: [
        ...(record.changeHistory || []),
        createAuditEntry(rcaRequired === 'Yes' ? 'RCA created from Engineering decision' : closeWithoutRca ? 'Investigation closed without RCA' : 'Engineering investigation updated', {
          editedBy: record.assignedInvestigator || demoUsers.engineer.name,
          userRole: 'Engineering',
          field: 'workflowStatus',
          previousValue: record.workflowStatus,
          newValue: workflowStatus
        })
      ]
    };
    const updated = { ...record, ...updates };
    updateStoredDowntimeRecord(record.downtimeReference, () => updated);
    onRecordUpdate(updated);
  };

  const rcaUnlocked = form.rcaRequired === 'Yes' || record.rcaRequired === 'Yes';

  return (
    <div className="space-y-5">
      <DetailGrid rows={[
        ['Investigation No.', record.investigationReference],
        ['Downtime Reference', record.downtimeReference],
        ['Assigned Engineer', record.assignedInvestigator || engineeringDemo.investigator],
        ['Machine / Department', `${record.machine} / ${record.department}`]
      ]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <FormField label="Problem Statement"><textarea className={`${inputClass} min-h-28`} value={form.problemStatement} onChange={(event) => setForm((current) => ({ ...current, problemStatement: event.target.value }))} /></FormField>
        <FormField label="Investigation Notes"><textarea className={`${inputClass} min-h-28`} value={form.investigationNotes} onChange={(event) => setForm((current) => ({ ...current, investigationNotes: event.target.value }))} /></FormField>
        <FormField label="Evidence"><textarea className={`${inputClass} min-h-28`} value={form.evidence} onChange={(event) => setForm((current) => ({ ...current, evidence: event.target.value }))} placeholder="Inspection results, measurements, alarm logs, and supporting evidence" /></FormField>
        <FormField label="Findings"><textarea className={`${inputClass} min-h-28`} value={form.findings} onChange={(event) => setForm((current) => ({ ...current, findings: event.target.value }))} /></FormField>
        <FormField label="Preliminary Cause" span="lg:col-span-2"><textarea className={`${inputClass} min-h-24`} value={form.preliminaryCause} onChange={(event) => setForm((current) => ({ ...current, preliminaryCause: event.target.value }))} /></FormField>
        <FormField label="Photos and Attachments" span="lg:col-span-2">
          <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" className={inputClass} onChange={(event) => setForm((current) => ({ ...current, attachmentNames: [...event.target.files].map((file) => file.name) }))} />
        </FormField>
      </div>
      <div className="rounded-md border border-factory-line bg-factory-panel p-4 dark:border-slate-700 dark:bg-slate-800">
        <h3 className="font-semibold text-factory-ink dark:text-white">AI Analysis</h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{record.aiAnalysis?.incidentSummary || 'No AI preliminary analysis has been generated for this case.'}</p>
      </div>
      <div className="rounded-md border border-factory-line p-4 dark:border-slate-700">
        <h3 className="font-semibold text-factory-ink dark:text-white">RCA Required?</h3>
        <div className="mt-3 flex gap-6">
          {['No', 'Yes'].map((option) => <label key={option} className="flex items-center gap-2 text-sm font-semibold"><input type="radio" name="rca-required" checked={form.rcaRequired === option} onChange={() => setForm((current) => ({ ...current, rcaRequired: option }))} /> {option}</label>)}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={() => saveInvestigation(false)} className="rounded-md bg-factory-teal px-4 py-2 text-sm font-semibold text-white">Save Investigation</button>
          {form.rcaRequired === 'No' ? <button type="button" onClick={() => saveInvestigation(true)} className="rounded-md bg-factory-green px-4 py-2 text-sm font-semibold text-white">Close Investigation</button> : null}
        </div>
        {rcaUnlocked ? <p className="mt-3 text-sm font-semibold text-factory-teal dark:text-cyan-300">RCA {record.rcaReference} is unlocked. Complete the RCA tab before closing the case.</p> : null}
      </div>
    </div>
  );
}

function RcaWorkspace({ record, onRecordUpdate }) {
  const unlocked = record.rcaRequired === 'Yes' || normalizeWorkflowStatus(record.workflowStatus) === 'RCA In Progress' || normalizeWorkflowStatus(record.workflowStatus) === 'RCA';
  const [form, setForm] = useState({
    fiveWhy: record.fiveWhy || '',
    fishbone: record.fishbone || '',
    rootCause: record.rootCause || record.confirmedCause || '',
    contributingCauses: record.contributingCauses || '',
    correctiveAction: record.correctiveAction || '',
    correctiveResponsible: record.correctiveResponsible || '',
    correctiveDueDate: record.correctiveDueDate || '',
    correctiveStatus: record.correctiveStatus || 'Not Started',
    preventiveAction: record.preventiveAction || '',
    preventiveResponsible: record.preventiveResponsible || '',
    preventiveDueDate: record.preventiveDueDate || '',
    preventiveStatus: record.preventiveStatus || 'Not Started',
    verificationMethod: record.verificationMethod || '',
    verifiedBy: record.verifiedBy || '',
    verificationDate: record.verificationDate || '',
    effectivenessReview: record.effectivenessReview || '',
    fmeaLink: record.fmeaLink || ''
  });

  if (!unlocked) {
    return <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">RCA is locked until Engineering selects Yes for “RCA Required?”.</div>;
  }

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const saveRca = (closeCase = false) => {
    const updated = {
      ...record,
      ...form,
      confirmedCause: form.rootCause,
      workflowStatus: closeCase ? 'Closed' : 'RCA In Progress',
      correctiveActionOpen: !closeCase && form.correctiveStatus !== 'Completed',
      changeHistory: [...(record.changeHistory || []), createAuditEntry(closeCase ? 'Case closed after RCA' : 'RCA workspace updated', {
        editedBy: record.assignedInvestigator || demoUsers.engineer.name,
        userRole: 'Engineering',
        field: 'workflowStatus',
        previousValue: record.workflowStatus,
        newValue: closeCase ? 'Closed' : 'RCA In Progress'
      })]
    };
    updateStoredDowntimeRecord(record.downtimeReference, () => updated);
    onRecordUpdate(updated);
  };
  const actionStatuses = ['Not Started', 'In Progress', 'Completed', 'Verified'];

  return (
    <div className="space-y-5">
      <Panel title="RCA Information" icon={FileText}><DetailGrid rows={[
        ['RCA Number', record.rcaReference],
        ['Linked Downtime', record.downtimeReference],
        ['Linked Investigation', record.investigationReference],
        ['RCA Status', normalizeWorkflowStatus(record.workflowStatus)]
      ]} /></Panel>
      <Panel title="Inherited Investigation Information" icon={Search}><DetailGrid rows={[
        ['Machine', record.machine],
        ['Department', record.department],
        ['Operator', record.reporter || record.reporterName],
        ['Supervisor', record.approvedBy || record.assignedSupervisor],
        ['Investigation Notes', record.investigationNotes],
        ['Photos / Attachments', record.engineeringAttachments],
        ['AI Analysis', record.aiAnalysis?.incidentSummary],
        ['Findings', record.findings]
      ]} /></Panel>
      <Panel title="Root Cause Analysis" icon={ListChecks}><div className="grid gap-4 lg:grid-cols-2">
        <FormField label="5 Why"><textarea className={`${inputClass} min-h-32`} value={form.fiveWhy} onChange={(event) => setField('fiveWhy', event.target.value)} /></FormField>
        <FormField label="Fishbone (optional)"><textarea className={`${inputClass} min-h-32`} value={form.fishbone} onChange={(event) => setField('fishbone', event.target.value)} /></FormField>
        <FormField label="Root Cause"><textarea className={`${inputClass} min-h-24`} value={form.rootCause} onChange={(event) => setField('rootCause', event.target.value)} /></FormField>
        <FormField label="Contributing Causes"><textarea className={`${inputClass} min-h-24`} value={form.contributingCauses} onChange={(event) => setField('contributingCauses', event.target.value)} /></FormField>
      </div></Panel>
      {[
        ['Corrective Actions', 'correctiveAction', 'correctiveResponsible', 'correctiveDueDate', 'correctiveStatus'],
        ['Preventive Actions', 'preventiveAction', 'preventiveResponsible', 'preventiveDueDate', 'preventiveStatus']
      ].map(([title, action, responsible, dueDate, status]) => (
        <Panel key={title} title={title} icon={CheckCircle2}><div className="grid gap-4 lg:grid-cols-4">
          <FormField label="Action" span="lg:col-span-4"><textarea className={`${inputClass} min-h-20`} value={form[action]} onChange={(event) => setField(action, event.target.value)} /></FormField>
          <FormField label="Responsible Person" span="lg:col-span-2"><input className={inputClass} value={form[responsible]} onChange={(event) => setField(responsible, event.target.value)} /></FormField>
          <FormField label="Due Date"><input type="date" className={inputClass} value={form[dueDate]} onChange={(event) => setField(dueDate, event.target.value)} /></FormField>
          <FormField label="Status"><select className={inputClass} value={form[status]} onChange={(event) => setField(status, event.target.value)}>{actionStatuses.map((option) => <option key={option}>{option}</option>)}</select></FormField>
        </div></Panel>
      ))}
      <Panel title="Verification and Effectiveness Review" icon={ShieldCheck}><div className="grid gap-4 lg:grid-cols-3">
        <FormField label="Verification Method" span="lg:col-span-3"><textarea className={`${inputClass} min-h-20`} value={form.verificationMethod} onChange={(event) => setField('verificationMethod', event.target.value)} /></FormField>
        <FormField label="Verified By"><input className={inputClass} value={form.verifiedBy} onChange={(event) => setField('verifiedBy', event.target.value)} /></FormField>
        <FormField label="Verification Date"><input type="date" className={inputClass} value={form.verificationDate} onChange={(event) => setField('verificationDate', event.target.value)} /></FormField>
        <FormField label="Effectiveness Review"><input className={inputClass} value={form.effectivenessReview} onChange={(event) => setField('effectivenessReview', event.target.value)} /></FormField>
      </div></Panel>
      <Panel title="FMEA" icon={Activity}><div className="grid gap-4 lg:grid-cols-[1fr_auto_auto]">
        <FormField label="Existing FMEA Link"><input className={inputClass} value={form.fmeaLink} onChange={(event) => setField('fmeaLink', event.target.value)} placeholder="FMEA record or machine profile link" /></FormField>
        <button type="button" className="self-end rounded-md border border-factory-line px-4 py-2.5 text-sm font-semibold text-factory-teal dark:border-slate-700">Create New FMEA</button>
        <button type="button" className="self-end rounded-md border border-factory-line px-4 py-2.5 text-sm font-semibold text-factory-teal dark:border-slate-700">Update Existing FMEA</button>
      </div></Panel>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => saveRca(false)} className="rounded-md bg-factory-teal px-4 py-2.5 text-sm font-semibold text-white">Save RCA</button>
        <button type="button" onClick={() => saveRca(true)} className="rounded-md bg-factory-green px-4 py-2.5 text-sm font-semibold text-white">Close Case</button>
      </div>
    </div>
  );
}

function RcaImprovementWorkspace({ record, onRecordUpdate }) {
  const unlocked = record.rcaRequired === 'Yes' || ['RCA In Progress', 'RCA'].includes(normalizeWorkflowStatus(record.workflowStatus));
  const makeId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const [form, setForm] = useState({
    fiveWhy: record.fiveWhy || '',
    fishbone: record.fishbone || '',
    rootCause: record.rootCause || record.confirmedCause || '',
    contributingFactors: record.contributingFactors || record.contributingCauses || '',
    immediateCorrectiveAction: record.immediateCorrectiveAction || {
      action: record.correctiveAction || record.immediateActionTaken || '',
      completedBy: record.correctiveResponsible || '',
      completionDate: record.correctiveDueDate || ''
    },
    preventiveActions: record.preventiveActions?.length ? record.preventiveActions : [{
      id: makeId('pa'),
      action: record.preventiveAction || '',
      responsiblePerson: record.preventiveResponsible || '',
      targetCompletionDate: record.preventiveDueDate || '',
      status: record.preventiveStatus || 'Not Started'
    }],
    preventiveMaintenanceRecommendations: record.preventiveMaintenanceRecommendations?.length ? record.preventiveMaintenanceRecommendations : [{
      id: makeId('pm'),
      maintenanceTask: '',
      suggestedFrequency: '',
      responsibleDepartment: 'Engineering',
      priority: 'Medium',
      status: 'Proposed',
      source: 'RCA',
      convertibleToPmTask: true,
      pmTaskId: null
    }],
    aiRecommendations: record.rcaAiRecommendations?.length ? record.rcaAiRecommendations : [
      {
        id: 'ai-preventive-1',
        type: 'Preventive Action',
        text: `Update the ${record.machine} inspection procedure for the identified failure mode.`,
        status: 'Suggested'
      },
      {
        id: 'ai-maintenance-1',
        type: 'Maintenance Task',
        text: `Introduce a monthly condition inspection for ${record.machine}.`,
        frequency: 'Monthly',
        responsibleDepartment: 'Engineering',
        priority: 'Medium',
        status: 'Suggested'
      }
    ],
    verificationMethod: record.verificationMethod || '',
    verifiedBy: record.verifiedBy || '',
    verificationDate: record.verificationDate || '',
    actionEffective: record.actionEffective || '',
    followUpComments: record.followUpComments || record.effectivenessReview || ''
  });
  const [editingAiId, setEditingAiId] = useState('');
  const [completionErrors, setCompletionErrors] = useState([]);

  if (!unlocked) {
    return <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">RCA is locked until Engineering selects Yes for "RCA Required?".</div>;
  }

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const updateImmediate = (field, value) => setForm((current) => ({ ...current, immediateCorrectiveAction: { ...current.immediateCorrectiveAction, [field]: value } }));
  const updateItem = (list, id, field, value) => setForm((current) => ({ ...current, [list]: current[list].map((item) => item.id === id ? { ...item, [field]: value } : item) }));
  const removeItem = (list, id) => setForm((current) => ({ ...current, [list]: current[list].filter((item) => item.id !== id) }));
  const addPreventive = () => setForm((current) => ({ ...current, preventiveActions: [...current.preventiveActions, { id: makeId('pa'), action: '', responsiblePerson: '', targetCompletionDate: '', status: 'Not Started' }] }));
  const addMaintenance = () => setForm((current) => ({ ...current, preventiveMaintenanceRecommendations: [...current.preventiveMaintenanceRecommendations, { id: makeId('pm'), maintenanceTask: '', suggestedFrequency: '', responsibleDepartment: 'Engineering', priority: 'Medium', status: 'Proposed', source: 'RCA', convertibleToPmTask: true, pmTaskId: null }] }));
  const decideAi = (recommendation, status) => {
    setForm((current) => {
      const next = { ...current, aiRecommendations: current.aiRecommendations.map((item) => item.id === recommendation.id ? { ...item, status } : item) };
      if (status === 'Accepted' && recommendation.status !== 'Accepted' && recommendation.type === 'Preventive Action') {
        next.preventiveActions = [...current.preventiveActions, { id: makeId('pa'), action: recommendation.text, responsiblePerson: '', targetCompletionDate: '', status: 'Not Started', sourceAiRecommendationId: recommendation.id }];
      }
      if (status === 'Accepted' && recommendation.status !== 'Accepted' && recommendation.type === 'Maintenance Task') {
        next.preventiveMaintenanceRecommendations = [...current.preventiveMaintenanceRecommendations, { id: makeId('pm'), maintenanceTask: recommendation.text, suggestedFrequency: recommendation.frequency || '', responsibleDepartment: recommendation.responsibleDepartment || 'Engineering', priority: recommendation.priority || 'Medium', status: 'Proposed', source: 'AI Recommendation accepted by Engineer', sourceAiRecommendationId: recommendation.id, convertibleToPmTask: true, pmTaskId: null }];
      }
      return next;
    });
  };
  const completionChecks = [
    ['Root Cause Analysis', Boolean(form.fiveWhy.trim() && form.rootCause.trim())],
    ['Immediate Corrective Action', Boolean(form.immediateCorrectiveAction.action?.trim() && form.immediateCorrectiveAction.completedBy?.trim() && form.immediateCorrectiveAction.completionDate)],
    ['Preventive Action Plan', Boolean(form.preventiveActions.length && form.preventiveActions.every((item) => item.action.trim() && item.responsiblePerson.trim() && item.targetCompletionDate && item.status))],
    ['Preventive Maintenance Recommendation', Boolean(form.preventiveMaintenanceRecommendations.length && form.preventiveMaintenanceRecommendations.every((item) => item.maintenanceTask.trim() && item.suggestedFrequency.trim() && item.responsibleDepartment && item.priority && item.status))]
  ];
  const saveRca = (closeRca = false) => {
    const errors = closeRca ? completionChecks.filter(([, complete]) => !complete).map(([label]) => `${label} must be completed before closing the RCA.`) : [];
    setCompletionErrors(errors);
    if (errors.length) return;
    const updated = {
      ...record,
      ...form,
      confirmedCause: form.rootCause,
      contributingCauses: form.contributingFactors,
      correctiveAction: form.immediateCorrectiveAction.action,
      preventiveAction: form.preventiveActions.map((item) => item.action).filter(Boolean).join('; '),
      preventiveMaintenanceRecommendations: form.preventiveMaintenanceRecommendations.map((item) => ({ ...item, source: item.source || 'RCA', convertibleToPmTask: true, pmTaskId: item.pmTaskId || null })),
      rcaAiRecommendations: form.aiRecommendations,
      effectivenessReview: form.followUpComments,
      workflowStatus: closeRca ? 'Closed' : 'RCA In Progress',
      correctiveActionOpen: !closeRca && form.preventiveActions.some((item) => !['Completed', 'Verified'].includes(item.status)),
      changeHistory: [...(record.changeHistory || []), createAuditEntry(closeRca ? 'RCA closed' : 'RCA improvement plan updated', {
        editedBy: record.assignedInvestigator || demoUsers.engineer.name,
        userRole: 'Engineering',
        field: 'workflowStatus',
        previousValue: record.workflowStatus,
        newValue: closeRca ? 'Closed' : 'RCA In Progress'
      })]
    };
    updateStoredDowntimeRecord(record.downtimeReference, () => updated);
    onRecordUpdate(updated);
  };
  const actionStatuses = ['Not Started', 'In Progress', 'Completed', 'Verified'];
  const pmStatuses = ['Proposed', 'Approved', 'Scheduled', 'Completed', 'Rejected'];

  return (
    <div className="space-y-5">
      <Panel title="1. RCA Summary" icon={FileText}><DetailGrid rows={[
        ['RCA Number', record.rcaReference],
        ['Linked Downtime Number', record.downtimeReference],
        ['Linked Investigation', record.investigationReference],
        ['Status', normalizeWorkflowStatus(record.workflowStatus)],
        ['Assigned Engineer', record.assignedInvestigator || engineeringDemo.investigator]
      ]} /></Panel>

      <Panel title="2. Root Cause Analysis" icon={ListChecks}><div className="grid gap-4 lg:grid-cols-2">
        <FormField label="5 Why Analysis"><textarea className={`${inputClass} min-h-32`} value={form.fiveWhy} onChange={(event) => setField('fiveWhy', event.target.value)} placeholder="Document each why and the supporting evidence." /></FormField>
        <FormField label="Fishbone Diagram (optional)"><textarea className={`${inputClass} min-h-32`} value={form.fishbone} onChange={(event) => setField('fishbone', event.target.value)} placeholder="People, machine, method, material, measurement, and environment." /></FormField>
        <FormField label="Root Cause"><textarea className={`${inputClass} min-h-24`} value={form.rootCause} onChange={(event) => setField('rootCause', event.target.value)} /></FormField>
        <FormField label="Contributing Factors"><textarea className={`${inputClass} min-h-24`} value={form.contributingFactors} onChange={(event) => setField('contributingFactors', event.target.value)} /></FormField>
      </div></Panel>

      <Panel title="3. Immediate Corrective Action" icon={Wrench}>
        <p className="mb-4 text-sm font-semibold text-slate-600 dark:text-slate-300">What was done to restore production?</p>
        <div className="grid gap-4 lg:grid-cols-4">
          <FormField label="Action" span="lg:col-span-2"><textarea className={`${inputClass} min-h-24`} value={form.immediateCorrectiveAction.action} onChange={(event) => updateImmediate('action', event.target.value)} placeholder="Example: Replaced bearing, reset inverter, or cleared blockage." /></FormField>
          <FormField label="Completed By"><input className={inputClass} value={form.immediateCorrectiveAction.completedBy} onChange={(event) => updateImmediate('completedBy', event.target.value)} /></FormField>
          <FormField label="Completion Date"><input type="date" className={inputClass} value={form.immediateCorrectiveAction.completionDate} onChange={(event) => updateImmediate('completionDate', event.target.value)} /></FormField>
        </div>
      </Panel>

      <Panel title="4. Preventive Action Plan" icon={CheckCircle2} action={<button type="button" onClick={addPreventive} className="inline-flex items-center gap-2 rounded-md bg-factory-teal px-3 py-2 text-xs font-semibold text-white"><Plus size={15} /> Add Action</button>}>
        <p className="mb-4 text-sm font-semibold text-slate-600 dark:text-slate-300">What actions will reduce the likelihood of recurrence?</p>
        <div className="space-y-4">{form.preventiveActions.map((item, index) => (
          <div key={item.id} className="grid gap-3 rounded-md border border-factory-line p-3 dark:border-slate-700 lg:grid-cols-12">
            <FormField label={`Preventive Action ${index + 1}`} span="lg:col-span-5"><textarea className={`${inputClass} min-h-20`} value={item.action} onChange={(event) => updateItem('preventiveActions', item.id, 'action', event.target.value)} /></FormField>
            <FormField label="Responsible Person" span="lg:col-span-3"><input className={inputClass} value={item.responsiblePerson} onChange={(event) => updateItem('preventiveActions', item.id, 'responsiblePerson', event.target.value)} /></FormField>
            <FormField label="Target Completion Date" span="lg:col-span-2"><input type="date" className={inputClass} value={item.targetCompletionDate} onChange={(event) => updateItem('preventiveActions', item.id, 'targetCompletionDate', event.target.value)} /></FormField>
            <FormField label="Status" span="lg:col-span-2"><div className="flex gap-2"><select className={inputClass} value={item.status} onChange={(event) => updateItem('preventiveActions', item.id, 'status', event.target.value)}>{actionStatuses.map((option) => <option key={option}>{option}</option>)}</select><button type="button" onClick={() => removeItem('preventiveActions', item.id)} className="rounded-md border border-factory-line p-2 text-factory-red dark:border-slate-700" aria-label="Remove preventive action"><Trash2 size={17} /></button></div></FormField>
          </div>
        ))}</div>
      </Panel>

      <Panel title="5. Preventive Maintenance Recommendations" icon={CalendarClock} action={<button type="button" onClick={addMaintenance} className="inline-flex items-center gap-2 rounded-md bg-factory-teal px-3 py-2 text-xs font-semibold text-white"><Plus size={15} /> Add Recommendation</button>}>
        <div className="mb-4 rounded-md bg-factory-panel p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">Recommendations are stored as structured RCA proposals and can later be converted into Preventive Maintenance tasks.</div>
        <div className="space-y-4">{form.preventiveMaintenanceRecommendations.map((item, index) => (
          <div key={item.id} className="grid gap-3 rounded-md border border-factory-line p-3 dark:border-slate-700 lg:grid-cols-12">
            <FormField label={`Maintenance Task ${index + 1}`} span="lg:col-span-4"><textarea className={`${inputClass} min-h-20`} value={item.maintenanceTask} onChange={(event) => updateItem('preventiveMaintenanceRecommendations', item.id, 'maintenanceTask', event.target.value)} /></FormField>
            <FormField label="Suggested Frequency" span="lg:col-span-2"><input className={inputClass} value={item.suggestedFrequency} onChange={(event) => updateItem('preventiveMaintenanceRecommendations', item.id, 'suggestedFrequency', event.target.value)} placeholder="Weekly, monthly, quarterly" /></FormField>
            <FormField label="Responsible Department" span="lg:col-span-2"><select className={inputClass} value={item.responsibleDepartment} onChange={(event) => updateItem('preventiveMaintenanceRecommendations', item.id, 'responsibleDepartment', event.target.value)}><option>Engineering</option><option>Production</option><option>Packing</option><option>Treats</option><option>Meats</option><option>Utilities</option></select></FormField>
            <FormField label="Priority" span="lg:col-span-2"><select className={inputClass} value={item.priority} onChange={(event) => updateItem('preventiveMaintenanceRecommendations', item.id, 'priority', event.target.value)}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></FormField>
            <FormField label="Status" span="lg:col-span-2"><div className="flex gap-2"><select className={inputClass} value={item.status} onChange={(event) => updateItem('preventiveMaintenanceRecommendations', item.id, 'status', event.target.value)}>{pmStatuses.map((option) => <option key={option}>{option}</option>)}</select><button type="button" onClick={() => removeItem('preventiveMaintenanceRecommendations', item.id)} className="rounded-md border border-factory-line p-2 text-factory-red dark:border-slate-700" aria-label="Remove maintenance recommendation"><Trash2 size={17} /></button></div></FormField>
          </div>
        ))}</div>
      </Panel>

      <Panel title="6. AI Recommendations" icon={Bot}>
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">Suggestions are never applied automatically. Engineering must accept, edit, or reject each recommendation.</div>
        <div className="space-y-3">{form.aiRecommendations.map((item) => (
          <div key={item.id} className="rounded-md border border-factory-line p-4 dark:border-slate-700">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1"><div className="text-xs font-semibold uppercase tracking-wide text-factory-teal">{item.type}</div>{editingAiId === item.id ? <textarea className={`${inputClass} mt-2 min-h-20`} value={item.text} onChange={(event) => updateItem('aiRecommendations', item.id, 'text', event.target.value)} /> : <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{item.text}</p>}<div className="mt-2 text-xs font-semibold text-slate-500">Decision: {item.status}</div></div>
              <div className="flex gap-2"><button type="button" onClick={() => decideAi(item, 'Accepted')} disabled={item.status === 'Accepted'} className="rounded-md border border-factory-line px-3 py-2 text-xs font-semibold text-factory-green disabled:opacity-40 dark:border-slate-700">Accept</button><button type="button" onClick={() => setEditingAiId((current) => current === item.id ? '' : item.id)} className="rounded-md border border-factory-line p-2 text-factory-teal dark:border-slate-700" aria-label="Edit AI recommendation"><Pencil size={16} /></button><button type="button" onClick={() => decideAi(item, 'Rejected')} className="rounded-md border border-factory-line p-2 text-factory-red dark:border-slate-700" aria-label="Reject AI recommendation"><X size={16} /></button></div>
            </div>
          </div>
        ))}</div>
      </Panel>

      <Panel title="7. Effectiveness Review" icon={ShieldCheck}><div className="grid gap-4 lg:grid-cols-3">
        <FormField label="Verification Method" span="lg:col-span-3"><textarea className={`${inputClass} min-h-20`} value={form.verificationMethod} onChange={(event) => setField('verificationMethod', event.target.value)} /></FormField>
        <FormField label="Verified By"><input className={inputClass} value={form.verifiedBy} onChange={(event) => setField('verifiedBy', event.target.value)} /></FormField>
        <FormField label="Verification Date"><input type="date" className={inputClass} value={form.verificationDate} onChange={(event) => setField('verificationDate', event.target.value)} /></FormField>
        <FormField label="Was the Action Effective?"><select className={inputClass} value={form.actionEffective} onChange={(event) => setField('actionEffective', event.target.value)}><option value="">Select result</option><option>Yes</option><option>No</option><option>Pending Review</option></select></FormField>
        <FormField label="Follow-up Comments" span="lg:col-span-3"><textarea className={`${inputClass} min-h-24`} value={form.followUpComments} onChange={(event) => setField('followUpComments', event.target.value)} /></FormField>
      </div></Panel>

      <Panel title="RCA Completion" icon={CheckCircle2}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{completionChecks.map(([label, complete]) => <div key={label} className={`rounded-md border p-3 text-sm font-semibold ${complete ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300' : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300'}`}>{complete ? 'Complete' : 'Required'}: {label}</div>)}</div>
        {completionErrors.length ? <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">{completionErrors.map((error) => <div key={error}>{error}</div>)}</div> : null}
      </Panel>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => saveRca(false)} className="rounded-md bg-factory-teal px-4 py-2.5 text-sm font-semibold text-white">Save RCA</button><button type="button" onClick={() => saveRca(true)} className="rounded-md bg-factory-green px-4 py-2.5 text-sm font-semibold text-white">Close RCA</button></div>
    </div>
  );
}

export function DowntimeCase() {
  const { reference } = useParams();
  const [caseParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(caseParams.get('tab') || 'Overview');
  const [caseOverride, setCaseOverride] = useState(null);
  const baseRecord = getCombinedWorkQueueEvents().find((event) => event.downtimeReference === reference);
  const record = caseOverride || baseRecord;
  const tabs = ['Overview', 'Operator Report', 'Supervisor Review', 'AI Preliminary Analysis', 'Engineering Investigation', 'RCA', 'Attachments', 'Change History'];

  if (!baseRecord) {
    return (
      <ShellPage title="Downtime Case" eyebrow="Case not found">
        <Panel title="Record unavailable" icon={AlertCircle}>
          <p className="text-sm text-slate-600 dark:text-slate-400">No downtime case was found for reference {reference}.</p>
          <Link to="/work-queue" className="mt-4 inline-flex rounded-md bg-factory-teal px-3 py-2 text-sm font-semibold text-white">Back to Work Queue</Link>
        </Panel>
      </ShellPage>
    );
  }

  const editable = canEditDowntimeRecord(record, demoUsers.operator);
  const lockedMessage = record.source === 'Historical Record'
    ? 'Historical imported records are read-only unless edited by an Administrator.'
    : 'Operator report fields are locked once Engineering Investigation begins. Closed records cannot be edited.';
  const confidence = getAiConfidence(record);

  return (
    <ShellPage title={record.downtimeReference} eyebrow="Downtime case">
      <WorkflowStatusCards record={record} />
      <Panel title="Case Summary" icon={ClipboardList}>
        <DetailGrid rows={[
          ['Downtime Reference', record.downtimeReference],
          ['Department', record.department],
          ['Machine', record.machine],
          ['Status', normalizeWorkflowStatus(record.workflowStatus)],
          ['Duration', `${record.minutes || record.downtimeMinutes || 0} min`],
          ['AI Confidence', `${record.aiAnalysis?.confidencePercent || confidence.confidence}%`],
          ['RCA Required', record.rcaRequired || (record.rcaRecommended ? 'Recommended' : 'No')],
          ['Open Corrective Actions', record.correctiveActionOpen ? 'Yes' : 'No'],
          ['Edit History Entries', record.changeHistory?.length || 0],
          ['Attachments', record.attachments?.length || 0],
          ['Linked FMEA', record.fmeaLink || (record.repeatFailure ? 'FMEA review recommended' : 'Not linked')]
        ]} />
      </Panel>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={ClipboardList} label="Downtime Reference" value={record.downtimeReference} note="Controlled document number" tone="teal" />
        <StatCard icon={Wrench} label="Machine" value={record.machine} note={record.department} tone="amber" />
        <StatCard icon={Timer} label="Duration" value={`${record.minutes || record.downtimeMinutes || 0} min`} note={record.date} tone="red" />
        <StatCard icon={ShieldCheck} label="Status" value={normalizeWorkflowStatus(record.workflowStatus)} note={editable ? 'Editable by permitted role' : 'Restricted editing'} tone={editable ? 'green' : 'amber'} />
        <StatCard icon={Search} label="Investigation Ref" value={record.investigationReference} note={`RCA ${record.rcaReference}`} tone="teal" />
      </div>

      <section className="rounded-lg border border-factory-line bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap gap-2 border-b border-factory-line p-3 dark:border-slate-700">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-md px-3 py-2 text-sm font-semibold ${activeTab === tab ? 'bg-factory-teal text-white' : 'bg-factory-panel text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="p-4">
          {activeTab === 'Overview' ? (
            <div className="space-y-4">
              <DetailGrid rows={[
                ['Downtime Reference', record.downtimeReference],
                ['Product / SKU', record.product || record.productSku],
                ['Batch Number', record.batchNumber],
                ['Planned or Unplanned', record.plannedType],
                ['Initial Responsibility Category', record.initialResponsibilityCategory],
                ['Reporter', record.reporter || record.reporterName],
                ['Assigned Supervisor', record.assignedSupervisor || demoUsers.supervisor.name],
                ['Assigned Engineering', record.assignedInvestigator],
                ['Source', record.source],
                ['Operator Permission', editableOperatorStatuses.includes(normalizeWorkflowStatus(record.workflowStatus)) ? 'Operator can edit' : 'View only'],
                ['Supervisor Permission', editableOperatorStatuses.includes(normalizeWorkflowStatus(record.workflowStatus)) ? 'Can edit and approve' : 'View only'],
                ['Engineering Permission', ['Engineering Investigation', 'AI Analysis', 'RCA In Progress', 'RCA'].includes(normalizeWorkflowStatus(record.workflowStatus)) ? 'Can edit technical sections' : 'View only']
              ]} />
              <div className="rounded-md border border-factory-line bg-factory-panel p-3 text-sm dark:border-slate-700 dark:bg-slate-800">
                <strong>{editable ? 'Editing allowed:' : 'Editing restricted:'}</strong> {editable ? 'The original encoder or assigned supervisor may update this case while it is in the early workflow states.' : lockedMessage}
              </div>
              <DowntimeEditPanel record={record} onRecordUpdate={setCaseOverride} />
            </div>
          ) : null}

          {activeTab === 'Operator Report' ? (
            <div className="space-y-4">
              <DetailGrid rows={[
                ['Reporter', record.reporter || record.reporterName],
                ['Department', record.department],
                ['Machine', record.machine],
                ['Product / SKU', record.product || record.productSku],
                ['Batch Number', record.batchNumber],
                ['Start Date/Time', record.startDateTime || record.date],
                ['End Date/Time', record.endDateTime || 'Not available'],
                ['Persons Involved', record.personsInvolved],
                ['Production Impact', record.productionImpact],
                ['Alarm or Fault Code', record.alarmCode],
                ['Symptoms', record.symptoms],
                ['Other Symptoms / Additional Observations', record.otherSymptoms]
              ]} />
              <DetailGrid rows={[
                ['What Happened', record.whatHappened || record.description],
                ['What Was Observed', record.whatWasObserved],
                ['Immediate Action Taken', record.immediateActionTaken],
                ['Result After Immediate Action', record.resultAfterImmediateAction],
                ['Additional Comments', record.additionalComments]
              ]} />
            </div>
          ) : null}

          {activeTab === 'Supervisor Review' ? (
            <DetailGrid rows={[
              ['Downtime Reference', record.downtimeReference],
              ['Review Status', normalizeWorkflowStatus(record.workflowStatus)],
              ['Approved By', record.approvedBy || 'Pending'],
              ['Approval Date and Time', record.approvalDateTime || 'Pending'],
              ['Supervisor Comments', record.supervisorComments || 'No comments recorded'],
              ['Priority', record.priority || record.severity || 'Normal'],
              ['Urgent Escalation', record.urgent ? 'Yes' : 'No'],
              ['Available Actions', 'Approve, Edit & Approve, Return for Clarification']
            ]} />
          ) : null}

          {activeTab === 'AI Preliminary Analysis' ? (
            <div className="space-y-4">
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">
                AI-generated analysis is preliminary and must not be treated as a confirmed root cause. Final findings must be reviewed and approved by Engineering or the responsible department.
              </div>
              <AiAnalysisPanel record={record} />
            </div>
          ) : null}

          {activeTab === 'Engineering Investigation' ? (
            <EngineeringInvestigationPanel record={record} onRecordUpdate={setCaseOverride} />
          ) : null}

          {activeTab === 'RCA' ? (
            <RcaImprovementWorkspace record={record} onRecordUpdate={setCaseOverride} />
          ) : null}

          {activeTab === 'Attachments' ? (
            <DetailGrid rows={[
              ['Operator Attachments', record.attachments?.length ? record.attachments : 'No attachments recorded'],
              ['Engineering Attachments', record.engineeringAttachments || engineeringDemo.attachments],
              ['Historical Source Sheet', record.sourceSheet]
            ]} />
          ) : null}

          {activeTab === 'Change History' ? (
            <div className="space-y-3">
              <SimpleChangeHistory record={record} />
            </div>
          ) : null}
        </div>
      </section>
    </ShellPage>
  );
}

export function SupervisorReview() {
  const [review, setReview] = useState({
    comments: '',
    priority: 'Normal',
    urgent: false,
    status: 'Submitted for Supervisor Approval',
    approvedBy: '',
    approvalDateTime: '',
    assignedEngineering: '',
    correctedMachine: 'Extruder 1',
    correctedResponsibility: 'Mechanical',
    correctedStart: '08:14',
    correctedDescription: 'Extruder tripped during high-torque ramp-up while feeding Adult Lamb 15kg. Supervisor verified time and machine against the production log.'
  });
  const [error, setError] = useState('');
  const [auditTrail, setAuditTrail] = useState([
    ['09:13', 'Maria Santos', 'Created Downtime', '', '', ''],
    ['09:18', 'Maria Santos', 'Submitted for Approval', 'Status', 'Draft', 'Submitted for Supervisor Approval']
  ]);

  const report = {
    eventNumber: 'AFNZ-DT-2026-0002',
    reporter: 'Noah Wilson',
    department: 'Production',
    machine: 'Extruder 1',
    product: 'AFNZ Adult Lamb 15kg',
    batchNumber: 'B-AL15-0713',
    start: '2026-07-13 06:42',
    end: '2026-07-13 07:28',
    duration: '46 min',
    persons: 'Noah Wilson, Ethan Clarke',
    description: 'Extruder tripped during high-torque ramp-up while feeding Adult Lamb 15kg.',
    observations: 'Motor trip alarm, high load trend, product feed uneven before stop.',
    immediateAction: 'Stopped feed, isolated machine, cleared visible product build-up, called maintenance.',
    attachments: 'drive-panel.jpg, feed-throat-video.mp4',
    completeness: 92
  };

  function updateReview(field, value) {
    setReview((current) => ({ ...current, [field]: value }));
    setError('');
  }

  function approve() {
    const approvedAt = new Date().toLocaleString();
    setReview((current) => ({
      ...current,
      status: 'Engineering Investigation',
      approvedBy: current.approvedBy || 'Production Supervisor',
      approvalDateTime: approvedAt
    }));
    setAuditTrail((current) => [...current, ['09:25', review.approvedBy || 'Production Supervisor', 'Approved Record', 'Status', 'Submitted for Supervisor Approval', 'Engineering Investigation']]);
  }

  function editAndApprove() {
    const supervisor = review.approvedBy || 'Production Supervisor';
    const approvedAt = new Date().toLocaleString();
    setReview((current) => ({
      ...current,
      status: 'Engineering Investigation',
      approvedBy: supervisor,
      approvalDateTime: approvedAt
    }));
    setAuditTrail((current) => [
      ...current,
      ['09:22', supervisor, 'Changed Machine', 'Machine', 'Dryer', review.correctedMachine],
      ['09:23', supervisor, 'Changed Start Time', 'Start Time', '08:11', review.correctedStart],
      ['09:24', supervisor, 'Changed Responsibility', 'Responsibility', 'Unknown / To Be Investigated', review.correctedResponsibility],
      ['09:25', supervisor, 'Approved Record', 'Status', 'Submitted for Supervisor Approval', 'Engineering Investigation']
    ]);
  }

  function returnForClarification() {
    if (!review.comments.trim()) {
      setError('Supervisor comment is required when returning a report for clarification.');
      return;
    }
    setReview((current) => ({ ...current, status: 'Returned for Clarification' }));
    setAuditTrail((current) => [...current, ['09:25', review.approvedBy || 'Production Supervisor', 'Returned for Clarification', 'Status', 'Submitted for Supervisor Approval', 'Returned for Clarification']]);
  }

  function assignEngineering() {
    if (review.status !== 'Engineering Investigation') {
      setError('Supervisor approval is required before assigning Engineering.');
      return;
    }
    setReview((current) => ({
      ...current,
      status: 'Engineering Investigation',
      assignedEngineering: current.assignedEngineering || 'Reliability Engineering'
    }));
  }

  return (
    <ShellPage title="Supervisor Review" eyebrow="Production approval gate">
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <Panel title="Operator Report" icon={ClipboardList}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[
              ['Downtime reference', report.eventNumber],
              ['Department', report.department],
              ['Machine', report.machine],
              ['Product / SKU', report.product],
              ['Batch Number', report.batchNumber],
              ['Downtime start', report.start],
              ['Downtime end', report.end],
              ['Duration', report.duration],
              ['Persons involved', report.persons],
              ['Attachments', report.attachments]
            ].map(([label, value]) => (
              <div key={label} className="rounded-md bg-factory-panel p-3 dark:bg-slate-800">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
                <div className="mt-1 text-sm font-semibold text-factory-ink dark:text-white">{value}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <div className="rounded-md bg-factory-panel p-3 dark:bg-slate-800">
              <div className="text-sm font-semibold">Event description</div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{report.description}</p>
            </div>
            <div className="rounded-md bg-factory-panel p-3 dark:bg-slate-800">
              <div className="text-sm font-semibold">Observations</div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{report.observations}</p>
            </div>
            <div className="rounded-md bg-factory-panel p-3 dark:bg-slate-800">
              <div className="text-sm font-semibold">Immediate action</div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{report.immediateAction}</p>
            </div>
          </div>
        </Panel>

        <aside className="space-y-5">
          <Panel title="Completeness" icon={CheckCircle2}>
            <div className="text-4xl font-semibold text-factory-ink dark:text-white">{report.completeness}%</div>
            <div className="mt-3 h-2 rounded-full bg-factory-panel dark:bg-slate-800">
              <div className="h-2 rounded-full bg-factory-teal" style={{ width: `${report.completeness}%` }} />
            </div>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Ready for supervisor decision, with Engineering locked until approval.</p>
          </Panel>

          <Panel title="Supervisor Actions" icon={ShieldCheck}>
            <div className="space-y-3">
              <FormField label="Add Review Comments">
                <textarea className={`${inputClass} min-h-24 resize-y`} value={review.comments} onChange={(event) => updateReview('comments', event.target.value)} placeholder="Required when returning for clarification." />
              </FormField>
              <FormField label="Correct Machine">
                <select className={inputClass} value={review.correctedMachine} onChange={(event) => updateReview('correctedMachine', event.target.value)}>
                  {machinesByDepartment.Production.map((machine) => <option key={machine}>{machine}</option>)}
                </select>
              </FormField>
              <FormField label="Correct Responsibility">
                <select className={inputClass} value={review.correctedResponsibility} onChange={(event) => updateReview('correctedResponsibility', event.target.value)}>
                  {responsibilityOptions.map((option) => <option key={option}>{option}</option>)}
                </select>
              </FormField>
              <FormField label="Correct Start Time">
                <input className={inputClass} value={review.correctedStart} onChange={(event) => updateReview('correctedStart', event.target.value)} />
              </FormField>
              <FormField label="Correct Description">
                <textarea className={`${inputClass} min-h-24 resize-y`} value={review.correctedDescription} onChange={(event) => updateReview('correctedDescription', event.target.value)} />
              </FormField>
              <FormField label="Change Priority">
                <select className={inputClass} value={review.priority} onChange={(event) => updateReview('priority', event.target.value)}>
                  <option>Low</option>
                  <option>Normal</option>
                  <option>High</option>
                  <option>Critical</option>
                </select>
              </FormField>
              <label className="flex items-center gap-2 rounded-md border border-factory-line px-3 py-2 text-sm font-semibold dark:border-slate-700">
                <input type="checkbox" checked={review.urgent} onChange={(event) => updateReview('urgent', event.target.checked)} />
                <span>Mark Urgent Escalation</span>
              </label>
              <FormField label="Approved by">
                <input className={inputClass} value={review.approvedBy} onChange={(event) => updateReview('approvedBy', event.target.value)} placeholder="Production Supervisor" />
              </FormField>
              <FormField label="Assign Engineering">
                <input className={inputClass} value={review.assignedEngineering} onChange={(event) => updateReview('assignedEngineering', event.target.value)} placeholder="Reliability Engineering" />
              </FormField>
              {error ? <div className="rounded-md bg-red-50 p-2 text-sm font-semibold text-red-700 dark:bg-red-400/10 dark:text-red-300">{error}</div> : null}
              <div className="grid gap-2">
                <button type="button" onClick={approve} className="rounded-md bg-factory-teal px-3 py-2 text-sm font-semibold text-white">Approve</button>
                <button type="button" onClick={editAndApprove} className="rounded-md bg-factory-ink px-3 py-2 text-sm font-semibold text-white dark:bg-slate-700">Edit & Approve</button>
                <button type="button" onClick={returnForClarification} className="rounded-md border border-factory-line px-3 py-2 text-sm font-semibold text-factory-steel dark:border-slate-700 dark:text-slate-200">Return for Clarification</button>
                <button type="button" onClick={assignEngineering} className="rounded-md bg-factory-ink px-3 py-2 text-sm font-semibold text-white dark:bg-slate-700">Assign Engineering</button>
              </div>
            </div>
          </Panel>

          <Panel title="Review Outcome" icon={History}>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-3"><span>Status</span><strong className="text-right">{review.status}</strong></div>
              <div className="flex justify-between gap-3"><span>Priority</span><strong>{review.priority}</strong></div>
              <div className="flex justify-between gap-3"><span>Urgent</span><strong>{review.urgent ? 'Yes' : 'No'}</strong></div>
              <div className="flex justify-between gap-3"><span>Approved by</span><strong className="text-right">{review.approvedBy || 'Pending'}</strong></div>
              <div className="flex justify-between gap-3"><span>Approval date</span><strong className="text-right">{review.approvalDateTime || 'Pending'}</strong></div>
            </div>
          </Panel>
        </aside>
      </div>
      <Panel title="Audit Trail" icon={History}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-factory-line text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <th className="py-3 pr-3">Date & Time</th>
                <th className="py-3 pr-3">User</th>
                <th className="py-3 pr-3">Action</th>
                <th className="py-3 pr-3">Field Changed</th>
                <th className="py-3 pr-3">Old Value</th>
                <th className="py-3 pr-3">New Value</th>
              </tr>
            </thead>
            <tbody>
              {auditTrail.map((row) => (
                <tr key={row.join('-')} className="border-b border-factory-line dark:border-slate-700">
                  {row.map((cell, index) => <td key={index} className="py-3 pr-3">{cell || '-'}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </ShellPage>
  );
}

export function RootCauseAnalysis() {
  const navigate = useNavigate();
  const engineeringCases = getCombinedWorkQueueEvents()
    .filter((event) => {
      const status = normalizeWorkflowStatus(event.workflowStatus);
      return ['Engineering Investigation', 'AI Analysis', 'RCA In Progress', 'RCA'].includes(status) || event.rcaRequired === 'Yes';
    })
    .sort((left, right) => new Date(right.date || right.startDateTime) - new Date(left.date || left.startDateTime));

  return (
    <ShellPage title="Investigations" eyebrow="Engineering review and RCA workspace">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wrench} label="Engineering Queue" value={engineeringCases.length} note="Cases requiring Engineering review" tone="teal" />
        <StatCard icon={Search} label="Under Investigation" value={engineeringCases.filter((event) => normalizeWorkflowStatus(event.workflowStatus) === 'Engineering Investigation').length} note="Active investigations" tone="amber" />
        <StatCard icon={ListChecks} label="RCA Required" value={engineeringCases.filter((event) => event.rcaRequired === 'Yes').length} note="RCA workspaces unlocked" tone="red" />
        <StatCard icon={CheckCircle2} label="Ready for Closure" value={engineeringCases.filter((event) => event.rcaRequired === 'No' && event.findings).length} note="No RCA decision path" tone="green" />
      </div>
      <Panel title="Engineering Investigation Queue" icon={ClipboardList}>
        {engineeringCases.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] text-left text-sm">
              <thead>
                <tr className="border-b border-factory-line text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  <th className="py-3 pr-3">Investigation No.</th>
                  <th className="py-3 pr-3">Downtime Reference</th>
                  <th className="py-3 pr-3">Machine</th>
                  <th className="py-3 pr-3">Department</th>
                  <th className="py-3 pr-3">Date</th>
                  <th className="py-3 pr-3">Investigation Status</th>
                  <th className="py-3 pr-3">RCA Required</th>
                  <th className="py-3 pr-3">RCA Number</th>
                  <th className="py-3 pr-3">Assigned Engineer</th>
                  <th className="py-3 pr-3">Overall Status</th>
                </tr>
              </thead>
              <tbody>
                {engineeringCases.map((event) => {
                  const status = normalizeWorkflowStatus(event.workflowStatus);
                  const rcaRequired = event.rcaRequired === 'Yes' ? 'Yes' : event.rcaRequired === 'No' ? 'No' : 'Decision Pending';
                  return (
                    <tr
                      key={event.downtimeReference}
                      onClick={() => navigate(`/downtime-case/${event.downtimeReference}?tab=Engineering%20Investigation`)}
                      className="cursor-pointer border-b border-factory-line transition hover:bg-factory-panel dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <td className="py-3 pr-3 font-semibold text-factory-teal dark:text-cyan-300">{event.investigationReference}</td>
                      <td className="py-3 pr-3">{event.downtimeReference}</td>
                      <td className="py-3 pr-3 font-semibold">{event.machine}</td>
                      <td className="py-3 pr-3">{event.department}</td>
                      <td className="py-3 pr-3">{event.date || String(event.startDateTime || '').slice(0, 10)}</td>
                      <td className="py-3 pr-3">{event.findings ? 'Findings Recorded' : 'Investigation Open'}</td>
                      <td className="py-3 pr-3">{rcaRequired}</td>
                      <td className="py-3 pr-3">{event.rcaRequired === 'Yes' ? event.rcaReference : 'Not created'}</td>
                      <td className="py-3 pr-3">{event.assignedInvestigator || engineeringDemo.investigator}</td>
                      <td className="py-3 pr-3"><span className="rounded-md bg-factory-panel px-2 py-1 text-xs font-semibold dark:bg-slate-800">{status}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <ChartEmpty />}
      </Panel>
    </ShellPage>
  );
}

export function Reports() {
  const workQueueEvents = getCombinedWorkQueueEvents();
  const sourceMinutes = countBy(workQueueEvents, 'source');
  const departmentMinutes = countBy(workQueueEvents, 'department');
  const historicalCount = workQueueEvents.filter((event) => event.source === 'Historical Record').length;
  const directCount = workQueueEvents.length - historicalCount;

  return (
    <ShellPage title="Reports" eyebrow="Operational reporting">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={FileText} label="Application Entries" value={directCount} note="Direct downtime records" />
        <StatCard icon={History} label="Historical Records" value={historicalCount} note="Operations Report 2026 workbook" tone="amber" />
        <StatCard icon={Timer} label="Imported Minutes" value={`${sourceMinutes['Historical Record'] || 0} min`} note="Historical Record labelled records" tone="teal" />
        <StatCard icon={AlertCircle} label="Import Flags" value={importedHistoricalEvents.flatMap((event) => event.validationFlags).length} note="Records still flagged for review" tone="red" />
      </div>
      <Panel title="Downtime by Department" icon={BarChart3}>
        <BarList data={departmentMinutes} />
      </Panel>
    </ShellPage>
  );
}

export function Machines() {
  return (
    <ShellPage title="Machines" eyebrow="Asset register">
      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {machineProfiles.map((machine) => {
          const intelligence = getMachineIntelligence(machine);
          return (
            <article key={machine.slug} className="rounded-lg border border-factory-line bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{machine.department}</div>
                  <h2 className="mt-1 text-lg font-semibold text-factory-ink dark:text-white">{machine.name}</h2>
                </div>
                <div className={`rounded-md px-2 py-1 text-sm font-semibold ${machine.healthScore < 70 ? 'bg-red-100 text-red-700 dark:bg-red-400/10 dark:text-red-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300'}`}>
                  {machine.healthScore}
                </div>
              </div>
              <div className="mt-4 h-2 rounded-full bg-factory-panel dark:bg-slate-800">
                <div className={`h-2 rounded-full ${machine.healthScore < 70 ? 'bg-factory-red' : 'bg-factory-teal'}`} style={{ width: `${machine.healthScore}%` }} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Health Score', `${machine.healthScore}%`],
                  ['Current Status', machine.currentStatus],
                  ['Last Downtime', intelligence.lastDowntime],
                  ['Downtimes This Year', intelligence.downtimesThisYear],
                  ['Repeat Failures', machine.repeatFailureCount],
                  ['Open RCA', intelligence.openRca],
                  ['Average Repair Time (MTTR)', intelligence.averageRepairTime],
                  ['MTBF', machine.mtbf],
                  ['Most Common Failure', intelligence.mostCommonFailure],
                  ['Most Common Root Cause', intelligence.mostCommonRootCause],
                  ['Preventive Maintenance Due', intelligence.pmDue]
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md bg-factory-panel p-2 dark:bg-slate-800">
                    <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
                    <div className="mt-1 font-semibold text-factory-ink dark:text-white">{value}</div>
                  </div>
                ))}
              </div>
              <Link to={`/machines/${machine.slug}`} className="mt-4 inline-flex w-full justify-center rounded-md bg-factory-teal px-3 py-2 text-sm font-semibold text-white">
                View Full History
              </Link>
            </article>
          );
        })}
      </div>
    </ShellPage>
  );
}

export function MachineProfile() {
  const { machineId } = useParams();
  const machine = machineProfiles.find((item) => item.slug === machineId) ?? machineProfiles[0];
  const [activeTab, setActiveTab] = useState('Downtime History');
  const tabs = ['Downtime History', 'Repairs and Actions', 'Investigations', 'FMEA', 'Trends'];
  const importedMachineHistory = importedHistoricalEvents
    .filter((event) => event.machine === machine.name)
    .map((event) => [
      event.date || 'Not available',
      event.id,
      `${event.minutes} min`,
      event.initialResponsibilityCategory || 'Not recorded in historical file',
      event.confirmedCause || 'Not recorded in historical file',
      event.correctiveAction || 'Not available',
      'Historical Record'
    ]);
  const machineHistoryRows = [...machine.downtimeHistory, ...importedMachineHistory];

  return (
    <ShellPage title={machine.name} eyebrow="Machine profile">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Gauge} label="Health Score" value={machine.healthScore} note="Demo score from reliability factors" tone={machine.healthScore < 70 ? 'red' : 'teal'} />
        <StatCard icon={Timer} label="Downtime This Month" value={`${machine.totalDowntimeMonth}h`} note={`${machine.failures} failures recorded`} tone="amber" />
        <StatCard icon={Wrench} label="MTTR" value={machine.mttr} note={`MTBF ${machine.mtbf}`} />
        <StatCard icon={History} label="Repeat Failures" value={machine.repeatFailureCount} note="Recurring failure indicators" tone="red" />
        <StatCard icon={ShieldCheck} label="Open Actions" value={machine.openCorrectiveActions} note={`${machine.openInvestigations} investigations open`} tone="green" />
      </div>

      <Panel title="Machine Health Score Explanation" icon={Activity}>
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <div className="rounded-md bg-factory-panel p-4 text-center dark:bg-slate-800">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Current Status</div>
            <div className="mt-2 text-xl font-semibold">{machine.currentStatus}</div>
            <div className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              Department: <strong className="text-factory-ink dark:text-white">{machine.department}</strong>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {machine.healthReasons.map((reason) => (
              <div key={reason} className="rounded-md border border-factory-line bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900">
                {reason}
              </div>
            ))}
            <div className="rounded-md border border-factory-line bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900">
              Score uses downtime frequency, downtime hours, MTTR, MTBF, repeat failures, open and overdue corrective actions, and high-risk FMEA items.
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Recurring Failure Detection" icon={AlertCircle}>
        <div className="flex flex-wrap gap-2">
          {machine.recurringFlags.map((flag) => (
            <span key={flag} className="rounded-md bg-red-100 px-3 py-2 text-sm font-semibold text-red-700 dark:bg-red-400/10 dark:text-red-300">
              {flag}
            </span>
          ))}
        </div>
      </Panel>

      <section className="rounded-lg border border-factory-line bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap gap-2 border-b border-factory-line p-3 dark:border-slate-700">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-md px-3 py-2 text-sm font-semibold ${activeTab === tab ? 'bg-factory-teal text-white' : 'bg-factory-panel text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="p-4">
          {activeTab === 'Downtime History' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-factory-line text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    <th className="py-3 pr-3">Date</th>
                    <th className="py-3 pr-3">Downtime Reference</th>
                    <th className="py-3 pr-3">Duration</th>
                    <th className="py-3 pr-3">Initial Responsibility Category</th>
                    <th className="py-3 pr-3">Confirmed Cause</th>
                    <th className="py-3 pr-3">Action Taken</th>
                    <th className="py-3 pr-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {machineHistoryRows.map((row) => (
                    <tr key={row[1]} className="border-b border-factory-line dark:border-slate-700">
                      {row.map((cell) => <td key={cell} className="py-3 pr-3">{cell}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {activeTab === 'Repairs and Actions' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead>
                  <tr className="border-b border-factory-line text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    <th className="py-3 pr-3">Repair Date</th>
                    <th className="py-3 pr-3">Repair Description</th>
                    <th className="py-3 pr-3">Person Responsible</th>
                    <th className="py-3 pr-3">Parts Replaced</th>
                    <th className="py-3 pr-3">Temporary or Permanent Repair</th>
                    <th className="py-3 pr-3">Verification Result</th>
                    <th className="py-3 pr-3">Linked Downtime Event</th>
                    <th className="py-3 pr-3">Linked Investigation</th>
                  </tr>
                </thead>
                <tbody>
                  {machine.repairs.map((row) => (
                    <tr key={row[0] + row[1]} className="border-b border-factory-line dark:border-slate-700">
                      {row.map((cell) => <td key={cell} className="py-3 pr-3">{cell}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {activeTab === 'Investigations' ? <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-400">{machine.investigations.map((item) => <li key={item}>{item}</li>)}</ul> : null}
          {activeTab === 'FMEA' ? <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-400">{machine.fmea.map((item) => <li key={item}>{item}</li>)}</ul> : null}
          {activeTab === 'Trends' ? <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-400">{machine.trends.map((item) => <li key={item}>{item}</li>)}</ul> : null}
        </div>
      </section>
    </ShellPage>
  );
}

export function Departments() {
  return (
    <ShellPage title="Departments" eyebrow="Operational ownership">
      <PlaceholderGrid items={[
        { icon: Building2, title: 'Production', text: 'Responsible for shift execution, downtime confirmation, and first response information.' },
        { icon: Wrench, title: 'Maintenance', text: 'Owns repair activity, technical follow-up, and preventive action completion tracking.' },
        { icon: ShieldCheck, title: 'Quality', text: 'Reviews quality holds, product impact, and release-related downtime classifications.' }
      ]} />
    </ShellPage>
  );
}

export function Users() {
  return (
    <ShellPage title="Users" eyebrow="Access placeholder">
      <PlaceholderGrid items={[
        { icon: UsersIcon, title: 'Supervisors', text: 'Role cards will define who can review, approve, and close downtime investigations.' },
        { icon: Factory, title: 'Operators', text: 'Operator access placeholders are ready for line-specific downtime entry permissions.' },
        { icon: ShieldCheck, title: 'Administrators', text: 'Admin role placeholders are prepared for user management and configuration access.' }
      ]} />
    </ShellPage>
  );
}

export function Settings() {
  return (
    <ShellPage title="Settings" eyebrow="System configuration">
      <PlaceholderGrid items={[
        { icon: SettingsIcon, title: 'Downtime Categories', text: 'Configurable loss groups, reason codes, and escalation thresholds will be managed here.' },
        { icon: Building2, title: 'Site Structure', text: 'Placeholder for departments, lines, machines, and shift calendars.' },
        { icon: Bot, title: 'Analysis Preferences', text: 'Future decision-support settings and recommendation controls will appear in this area.' }
      ]} />
    </ShellPage>
  );
}
