import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const file = '../apps/web/public/artifacts/interview-scheduling-resolver-n8n/interview-scheduling-resolver-n8n.json';
const flow = JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const nodes = Object.fromEntries(flow.nodes.map(node => [node.name, node]));
const webhook = 'Greenhouse Webhook — interview_requested';
const verified = 'Verify Signature + Extract Participants';
const intake = 'Candidate Availability Intake';
const prepare = 'Prepare Calendar Request';
const ready = 'Calendar Request Ready?';
const calendar = 'Google Calendar — freeBusy Query';
const resolve = 'Resolve Conflicts — Intersect + Rank Slots';
const found = 'Slots Found?';
const proposals = 'Slack — Notify Recruiter with Proposed Slots';
const manual = 'Slack — Escalate No-Availability';

const recruiter = 'recruiter@example.invalid';
const interviewer = 'interviewer@example.invalid';
const win = (start, end) => ({ start, end });
const morning = win('2027-01-05T09:00:00-05:00', '2027-01-05T11:00:00-05:00');

// Fake n8n's Luxon surface with an independent New York clock. Count local
// midnights on an hourly UTC timeline, including the long and short days.
function clock(instant) {
  const ms = Date.parse(instant);
  const hour = 3600000;
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', hourCycle: 'h23', timeZoneName: 'longOffset',
  });
  const parts = t => Object.fromEntries(format.formatToParts(t).map(p => [p.type, p.value]));
  function midnight(start) {
    return {
      plus({ days }) {
        assert.ok(Number.isInteger(days) && days > 0 && days <= 15);
        let cursor = start;
        while (days > 0) {
          cursor += hour;
          assert.ok(cursor - start <= 361 * hour);
          if (parts(cursor).hour === '00') days--;
        }
        return midnight(cursor);
      },
      toISO() {
        const { year, month, day, timeZoneName } = parts(start);
        return year + '-' + month + '-' + day + 'T00:00:00.000' + timeZoneName.slice(3);
      },
    };
  }
  return {
    toMillis: () => ms,
    setZone(zone) {
      assert.equal(zone, 'America/New_York');
      return {
        startOf(unit) {
          assert.equal(unit, 'day');
          let cursor = Math.floor(ms / hour) * hour;
          while (parts(cursor).hour !== '00') {
            cursor -= hour;
            assert.ok(ms - cursor <= 25 * hour);
          }
          return midnight(cursor);
        },
      };
    },
  };
}

const january = clock('2027-01-05T04:30:00Z');
const spring = clock('2027-03-12T12:00:00Z');
const autumn = clock('2027-11-05T12:00:00Z');

// Run the actual exported Code bodies with synthetic items only. There is no
// webhook, credential, network adapter, signing code or Slack client here.
function code(name, inputs, previous = {}, now = january) {
  const values = inputs.map(json => ({ json }));
  const items = runInNewContext('(function () {\n' + nodes[name].parameters.jsCode + '\n})()', {
    $now: now,
    $input: { first: () => values[0], all: () => values },
    $: key => ({ first: () => ({ json: previous[key] }) }),
    console: new Proxy({}, { get: () => () => assert.fail('Scheduling nodes must not log payloads') }),
  }, { timeout: 1000 });
  assert.equal(items.length, 1);
  return structuredClone(items[0].json);
}

function expression(source, $json) {
  const match = /^=\{\{ (.+) \}\}$/.exec(source);
  assert.ok(match);
  return runInNewContext(match[1], { $json }, { timeout: 1000 });
}

function target(from, index = 0) {
  const outputs = flow.connections[from].main[index];
  assert.equal(outputs.length, 1);
  assert.equal(outputs[0].index, 0);
  return outputs[0].node;
}

function route(name, item) {
  const node = nodes[name];
  assert.equal(node.type, 'n8n-nodes-base.if');
  assert.equal(node.typeVersion, 2);
  const filter = node.parameters.conditions;
  assert.equal(filter.options.typeValidation, 'strict');
  assert.equal(filter.combinator, 'and');
  assert.equal(filter.conditions.length, 1);
  const rule = filter.conditions[0];
  assert.deepEqual(rule.operator, { type: 'boolean', operation: 'true', singleValue: true });
  return target(name, expression(rule.leftValue, item) === true ? 0 : 1);
}

function message(name, item) {
  const text = nodes[name].parameters.text.replace(/\{\{ (.+?) \}\}/g,
    (_, expr) => runInNewContext(expr, { $json: item }, { timeout: 1000 }));
  assert.doesNotMatch(text, /@|sensitive|example\.invalid/);
  return text;
}

function example(windows = [morning]) {
  return {
    [verified]: { applicationId: '123', recruiterEmail: recruiter, allCalendarIds: [recruiter, interviewer] },
    [webhook]: { body: {
      action: 'candidate_stage_change',
      payload: {
        application: {
          id: 123, status: 'active', recruiter: { email: recruiter },
          current_stage: {
            id: 45,
            interviews: [{ id: 67, status: 'to_be_scheduled', interviewers: [{ email: interviewer }] }],
          },
        },
      },
    } },
    [intake]: {
      source: 'confirmed', applicationId: '123', stageId: '45', interviewId: '67', candidateWindows: windows,
    },
  };
}

function build(windows, now = january) {
  const previous = example(windows);
  const plan = code(prepare, [previous[intake]], previous, now);
  assert.equal(route(ready, plan), calendar);
  previous[prepare] = plan;
  const request = expression(nodes[calendar].parameters.jsonBody, plan);
  const response = {
    kind: 'calendar#freeBusy',
    timeMin: new Date(request.timeMin).toISOString(),
    timeMax: new Date(request.timeMax).toISOString(),
    calendars: { [recruiter]: { busy: [] }, [interviewer]: { busy: [] } },
  };
  return {
    previous, request, response,
    run: (...rows) => code(resolve, rows.length ? rows : [response], previous, now),
  };
}

function handoff(result, reason) {
  assert.equal(result.resolved, false);
  assert.equal(result.reason, reason);
  assert.deepEqual(result.proposedSlots, []);
  assert.equal(route(found, result), manual);
  assert.doesNotMatch(JSON.stringify(result), /@|sensitive|example\.invalid/);
  assert.match(message(manual, result), /Manual scheduling/);
}

test('inactive export has one serial calendar path and disabled, private message templates', () => {
  assert.equal(flow.active, false);
  assert.equal(flow.settings.saveManualExecutions, false);
  assert.equal(flow.settings.saveDataErrorExecution, 'none');
  assert.equal(flow.settings.saveDataSuccessExecution, 'none');
  assert.equal(nodes['Daily Backstop Cron — 8am ET weekdays'].disabled, true);
  assert.equal(flow.connections['Split Into Items'], undefined);
  assert.equal(flow.settings.saveExecutionProgress, false);
  assert.equal(target(verified), intake);
  for (const name of [intake, prepare, ready, calendar, resolve, found]) {
    assert.ok(!nodes[name].disabled);
  }
  assert.deepEqual(flow.connections[webhook].main[0].map(edge => edge.node),
    ['Respond 202 Accepted', verified]);
  assert.equal(target(intake), prepare);
  assert.equal(target(prepare), ready);
  assert.equal(target(calendar), resolve);
  assert.equal(target(resolve), found);
  for (const [gate, field] of [[ready, 'ready'], [found, 'resolved']]) {
    for (const v of ['true', 1, null, false, undefined]) assert.equal(route(gate, { [field]: v }), manual);
  }
  for (const name of [manual, proposals]) {
    const node = nodes[name];
    assert.equal(node.disabled, true);
    assert.equal(node.parameters.authentication, 'accessToken');
    assert.match(node.credentials.slackApi.id, /^PLACEHOLDER_/);
    assert.match(node.parameters.channelId.value, /^PLACEHOLDER_/);
  }
});

test('the sample never claims availability or reaches Calendar', () => {
  const previous = example();
  const sample = code(intake, [previous[verified]]);
  assert.deepEqual(sample, { source: 'sample', applicationId: '123', candidateWindows: [] });
  for (const input of [
    [], [sample], [{ ...sample, candidateWindows: [morning] }], [previous[intake], previous[intake]],
    [{ ...previous[intake], applicationId: '456' }], [{ ...previous[intake], candidateWindows: [] }],
  ]) {
    const result = code(prepare, input, previous);
    assert.equal(route(ready, result), manual);
    handoff(result, 'candidate_confirmation_required');
  }
});

for (const [label, change] of [
  ['a different action', body => { body.action = 'candidate_hired'; }],
  ['a rejected application', (_, app) => { app.status = 'rejected'; }],
  ['a contradictory rejection date', (_, app) => { app.rejected_at = '2027-01-03T12:00:00Z'; }],
  ['a prospect', (_, app) => { app.prospect = true; }],
  ['a different application', (_, app) => { app.id = 456; }],
  ['a stale stage confirmation', (_, app) => { app.current_stage.id = 46; }],
  ['competing stages', (body, app) => { body.payload.current_stage = { ...app.current_stage, id: 46 }; }],
  ['a nonnumeric stage ID', (_, app) => { app.current_stage.id = '45'; }],
  ['an absent stage ID', (_, app) => { delete app.current_stage.id; }],
  ['an unbound confirmation', (_, app, confirmation) => { delete confirmation.stageId; }],
  ['a different interview', (_, app) => { app.current_stage.interviews[0].id = 68; }],
  ['a missing interview ID', (_, app, confirmation) => { delete confirmation.interviewId; }],
  ['an already scheduled interview', (_, app) => { app.current_stage.interviews[0].status = 'scheduled'; }],
  ['an ambiguous interview start', (_, app) => {
    app.current_stage.interviews[0].start = { date_time: '2027-01-05T14:00:00Z' };
  }],
  ['no interviews', (_, app) => { app.current_stage.interviews = []; }],
  ['multiple interviews', (_, app) => {
    const rows = app.current_stage.interviews;
    rows.push({ ...rows[0], id: 68 });
  }],
]) {
  test('stop before Calendar for ' + label, () => {
    const previous = example();
    const body = previous[webhook].body;
    change(body, body.payload.application, previous[intake]);
    const decision = code(prepare, [previous[intake]], previous);
    assert.equal(route(ready, decision), manual);
    assert.equal(decision.request, undefined);
    handoff(decision, 'eligibility_recheck_required');
  });
}

test('Greenhouse IDs and a candidate recruiter field do not establish calendar identities', () => {
  const previous = example();
  const app = previous[webhook].body.payload.application;
  app.current_stage.interviews[0].interviewers = [{ id: 89, status: 'tentative' }];
  delete app.recruiter;
  app.candidate = { recruiter: { email: recruiter } };
  previous[verified].allCalendarIds = [];
  previous[verified].recruiterEmail = '';
  const decision = code(prepare, [previous[intake]], previous);
  assert.equal(route(ready, decision), manual);
  handoff(decision, 'panel_incomplete');
});

test('a partially extracted or oversized panel cannot shrink into a successful request', () => {
  for (const omit of [
    p => { p[verified].recruiterEmail = ''; },
    p => { p[verified].allCalendarIds.pop(); },
    p => { p[webhook].body.payload.application.current_stage.interviews[0].interviewers = []; },
    p => { p[webhook].body.payload.application.current_stage.interviews[0].interviewers.push({}); },
    p => {
      for (let i = 0; i < 49; i++) {
        const email = 'extra' + i + '@example.invalid';
        p[verified].allCalendarIds.push(email);
        p[webhook].body.payload.application.current_stage.interviews[0].interviewers.push({ email });
      }
    },
  ]) {
    const previous = example();
    omit(previous);
    const result = code(prepare, [previous[intake]], previous);
    assert.equal(route(ready, result), manual);
    handoff(result, 'panel_incomplete');
  }
});

test('HTTP Request 4.2 sends the full panel in JSON from next local midnight through day 14', () => {
  const node = nodes[calendar];
  assert.equal(node.typeVersion, 4.2);
  const params = node.parameters;
  assert.equal(params.url, 'https://www.googleapis.com/calendar/v3/freeBusy');
  assert.equal(params.method, 'POST');
  assert.equal(params.sendBody, true);
  assert.equal(params.contentType, 'json');
  assert.equal(params.specifyBody, 'json');
  assert.equal(params.body, undefined);
  assert.equal(params.options.response.response.neverError, false);
  assert.deepEqual(build().request, {
    timeZone: 'America/New_York',
    timeMin: '2027-01-05T00:00:00.000-05:00',
    timeMax: '2027-01-19T00:00:00.000-05:00',
    items: [{ id: recruiter }, { id: interviewer }],
  });
});

test('only explicit empty busy lists permit both options and a redacted proposal preview', () => {
  const result = build().run();
  assert.equal(route(found, result), proposals);
  assert.deepEqual(result.proposedSlots.map(s => s.start), ['2027-01-05T09:00:00-05:00', '2027-01-05T10:00:00-05:00']);
  assert.doesNotMatch(JSON.stringify(result), /@/);
  const preview = message(proposals, result);
  assert.match(preview, /09:00:00-05:00/);
  assert.match(preview, /Nothing reserved/);
});

test('missing, inaccessible or malformed calendar data always goes to manual scheduling', () => {
  for (const bad of [
    undefined, null, {}, { busy: null }, { busy: 'sensitive' },
    { busy: [], errors: [{ reason: 'sensitive' }] }, { busy: [], errors: 'sensitive' },
    { busy: [null] }, { busy: [{}] }, { busy: [win('invalid', morning.end)] },
    { busy: [win(morning.start, morning.start)] }, { busy: [win(morning.end, morning.start)] },
    { busy: [win('2027-01-05T09:00:00', morning.end)] },
  ]) {
    const { response, run } = build();
    if (bad === undefined) delete response.calendars[interviewer];
    else response.calendars[interviewer] = bad;
    handoff(run(), 'calendar_recheck_required');
  }
});

test('reject mismatched coverage, extra or grouped identities and ambiguous responses', () => {
  const { response, run } = build();
  for (const patch of [
    { timeMin: morning.start }, { timeMax: morning.end }, { timeMin: undefined },
    { error: 'sensitive' }, { groups: { group: {} } }, { kind: 'other' },
    { calendars: { ...response.calendars, extra: { busy: [] } } },
  ]) handoff(run({ ...response, ...patch }), 'calendar_recheck_required');
  handoff(run(response, response), 'calendar_recheck_required');
});

test('overlapping blocks cover the panel union, with exact ends available again', () => {
  const { response, run } = build();
  response.calendars[interviewer].busy = [win(morning.start, '2027-01-05T09:30:00-05:00')];
  assert.deepEqual(run().proposedSlots.map(s => s.start), ['2027-01-05T09:30:00-05:00']);
  response.calendars[recruiter].busy = [win('2027-01-05T09:15:00-05:00', morning.end)];
  handoff(run(), 'no_common_availability');
  response.calendars[interviewer].busy = [morning];
  handoff(run(), 'no_common_availability');
});

test('validate every candidate window, refuse offset guesses and never extend the query', () => {
  for (const bad of [
    null, win('2027-01-05T09:00:00', morning.end), win('2027-01-05T09:00:00-04:00', morning.end),
    win('2026-02-30T09:00:00Z', morning.end), win(morning.end, morning.start),
  ]) handoff(build([morning, bad]).run(), 'invalid_candidate_windows');
  handoff(build([win('2027-01-04T09:00:00Z', '2027-01-04T10:00:00Z')]).run(), 'no_common_availability');
  const { run } = build([win('2027-01-19T03:30:00Z', '2027-01-19T07:00:00Z')]);
  assert.deepEqual(run().proposedSlots.map(s => s.end), ['2027-01-18T23:30:00-05:00']);
});

test('reject a stale or unconfirmed intake even when calling the resolver directly', () => {
  const { previous, run } = build();
  previous[intake].source = 'sample';
  handoff(run(), 'candidate_confirmation_required');
  previous[intake].source = 'confirmed';
  previous[intake].stageId = '46';
  handoff(run(), 'eligibility_recheck_required');
  previous[intake].stageId = '45';
  previous[prepare].request.items.pop();
  handoff(run(), 'calendar_recheck_required');
});

test('deduplicate windows, cap proposals, and count recruiter load by New York date', () => {
  const { run, response } = build([morning, morning, win('2027-01-06T14:00:00Z', '2027-01-06T16:00:00Z')]);
  response.calendars[recruiter].busy = [win('2027-01-06T01:00:00Z', '2027-01-06T02:00:00Z')];
  const result = run();
  assert.equal(result.slotsEvaluated, 4);
  assert.deepEqual(result.proposedSlots.map(s => s.start), [
    '2027-01-06T09:00:00-05:00', '2027-01-05T09:00:00-05:00', '2027-01-06T10:00:00-05:00',
  ]);
});

test('spring forward gives 335 hours, no invented 02:30 or shifted noon exclusion', () => {
  const { response, run } = build([
    win('2027-03-14T01:00:00-05:00', '2027-03-14T03:00:00-04:00'),
    win('2027-03-15T11:30:00-04:00', '2027-03-15T13:00:00-04:00'),
  ], spring);
  assert.equal((Date.parse(response.timeMax) - Date.parse(response.timeMin)) / 3600000, 335);
  assert.deepEqual(run().proposedSlots.map(s => s.start), ['2027-03-15T12:00:00-04:00']);
  handoff(build([win('2027-03-14T02:30:00-05:00', '2027-03-14T06:00:00-04:00')], spring).run(),
    'invalid_candidate_windows');
});

test('fall back gives 337 hours, neither repeated 01:00 is a proposed start', () => {
  const { response, run } = build([
    win('2027-11-07T01:00:00-04:00', '2027-11-07T02:00:00-05:00'),
    win('2027-11-08T14:00:00Z', '2027-11-08T15:00:00Z'),
  ], autumn);
  assert.equal((Date.parse(response.timeMax) - Date.parse(response.timeMin)) / 3600000, 337);
  assert.deepEqual(run().proposedSlots.map(s => s.start), ['2027-11-08T09:00:00-05:00']);
});

test('a calendar read finishing after the start of the query requires a fresh check', () => {
  const { previous, response } = build();
  const afterMidnight = clock('2027-01-05T05:01:00Z');
  handoff(code(resolve, [response], previous, afterMidnight), 'calendar_recheck_required');
});

test('each individual is requested once and even the last interviewer can veto every slot', () => {
  const extra = 'extra@example.invalid';
  const previous = example();
  previous[webhook].body.payload.application.current_stage.interviews[0].interviewers.push(
    { email: extra }, { email: interviewer },
  );
  previous[verified].allCalendarIds.push(extra);
  const plan = code(prepare, [previous[intake]], previous);
  assert.deepEqual(plan.request.items, [recruiter, interviewer, extra].map(id => ({ id })));
  previous[prepare] = plan;
  const { response } = build();
  handoff(code(resolve, [response], previous), 'calendar_recheck_required');
  response.calendars[extra] = { busy: [morning] };
  handoff(code(resolve, [response], previous), 'no_common_availability');
});

test('preserve both exact busy boundaries and reject even a millisecond of conflict', () => {
  const { response, run } = build();
  response.calendars[recruiter].busy = [
    win('2027-01-05T13:00:00Z', '2027-01-05T14:00:00Z'),
    win('2027-01-05T16:00:00Z', '2027-01-05T16:30:00Z'),
  ];
  assert.equal(run().proposedSlots.length, 2);
  response.calendars[interviewer].busy = [win('2027-01-05T14:59:59.999Z', '2027-01-05T15:00:00.001Z')];
  handoff(run(), 'no_common_availability');
});
