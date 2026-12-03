// The clinical record, read straight from the supplied file so the portal and
// the brief can never drift apart. Nothing in the app writes to this.

import record from '../../take-home/data/case.json';

export const caseRecord = record;

export const patient = record.patient;
export const vaccine = record.vaccine;
export const clinicalUpdate = record.clinical_update;
export const milestones = record.milestones;
export const doses = record.doses;
export const blood = record.blood_monitoring;
export const immune = record.immune_response;
export const scans = record.scans;
export const updates = record.updates;
export const request = record.request;
export const rules = record.request.rules;
export const careTeam = record.care_team;

export type Dose = (typeof doses)[number];
export type Milestone = (typeof milestones)[number];
export type BloodResult = (typeof blood.results)[number];
export type ImmuneTarget = (typeof immune.targets)[number];
export type Scan = (typeof scans)[number];
export type UploadRules = typeof rules.upload;
export type HelpRules = typeof rules.help;

/** The patient's first name, for copy that speaks to him directly. */
export const firstName = patient.name.split(' ')[0] ?? patient.name;
