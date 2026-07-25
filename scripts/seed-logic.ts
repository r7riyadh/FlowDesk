import { SupabaseClient } from '@supabase/supabase-js';
import { faker } from '@faker-js/faker';

export async function seedDatabase(supabase: SupabaseClient) {
  console.log('🌱 Starting FlowDesk Database Seeding...');

  // 1. Core SLA Policies
  await supabase.from('sla_policies').upsert([
    { priority: 'low', response_minutes: 480, resolve_minutes: 2880 },
    { priority: 'medium', response_minutes: 240, resolve_minutes: 1440 },
    { priority: 'high', response_minutes: 60, resolve_minutes: 240 },
    { priority: 'critical', response_minutes: 15, resolve_minutes: 60 },
  ]);

  // 2. Teams & Departments
  await supabase.from('teams').upsert([
    { name: 'IT Support (L1)', tier: 'L1' },
    { name: 'Asset & Warranty (L2)', tier: 'L2' },
    { name: 'Identity & Access (L2)', tier: 'L2' },
    { name: 'Security (L2)', tier: 'L2' },
    { name: 'Engineering', tier: null },
    { name: 'Product', tier: null },
    { name: 'Marketing', tier: null },
    { name: 'Sales', tier: null },
    { name: 'Finance', tier: null },
    { name: 'Human Resources', tier: null },
    { name: 'IT Leadership', tier: null },
  ], { onConflict: 'name' });

  // 3. Demo Accounts & Users setup
  const demoUsersConfig = [
    { email: 'employee@flowdesk.demo', name: 'Alex Employee', role: 'employee', team: 'Sales' },
    { email: 'l1@flowdesk.demo', name: 'Taylor L1 Agent', role: 'l1_agent', team: 'IT Support (L1)' },
    { email: 'l2@flowdesk.demo', name: 'Jordan L2 Tech', role: 'l2_technician', team: 'Asset & Warranty (L2)' },
    { email: 'manager@flowdesk.demo', name: 'Morgan Manager', role: 'manager', team: 'IT Leadership' },
    { email: 'admin@flowdesk.demo', name: 'Sam Admin', role: 'admin', team: 'IT Leadership' },
  ];

  // Fetch all existing auth users to map existing emails to IDs
  const { data: allUsersList } = await supabase.auth.admin.listUsers();
  const existingUserMap = new Map(allUsersList?.users.map(u => [u.email?.toLowerCase(), u.id]) || []);

  const userIds: { id: string; email: string; name: string; role: string; team?: string }[] = [];

  for (const demo of demoUsersConfig) {
    let uid = existingUserMap.get(demo.email.toLowerCase());

    if (!uid) {
      const { data: authUser } = await supabase.auth.admin.createUser({
        email: demo.email,
        password: 'FlowDesk!2026',
        email_confirm: true,
        user_metadata: { full_name: demo.name, role: demo.role },
      }).catch(() => ({ data: { user: null } }));
      uid = authUser?.user?.id;
    }

    if (uid) {
      await supabase.from('profiles').upsert({
        id: uid,
        email: demo.email,
        full_name: demo.name,
        role: demo.role as any,
        team: demo.team,
        avatar_url: faker.image.avatar(),
      });
      userIds.push({ id: uid, email: demo.email, name: demo.name, role: demo.role, team: demo.team });
    }
  }
  // Generate extra users: 5 employees, 1 L1 agent, 1 L2 tech (making 12 users total)
  const extraUsersConfig = [
    ...Array.from({ length: 5 }).map((_, i) => ({
      email: `employee.${i + 1}@company.demo`,
      name: faker.person.fullName(),
      role: 'employee',
      team: faker.helpers.arrayElement(['Engineering', 'Marketing', 'Finance', 'Human Resources', 'Sales', 'Product']),
    })),
    ...Array.from({ length: 1 }).map((_, i) => ({
      email: `l1.agent.${i + 1}@company.demo`,
      name: faker.person.fullName(),
      role: 'l1_agent',
      team: 'IT Support (L1)',
    })),
    ...Array.from({ length: 1 }).map((_, i) => ({
      email: `l2.tech.${i + 1}@company.demo`,
      name: faker.person.fullName(),
      role: 'l2_technician',
      team: faker.helpers.arrayElement(['Asset & Warranty (L2)', 'Identity & Access (L2)', 'Security (L2)']),
    })),
  ];  for (const userConfig of extraUsersConfig) {
    let uid = existingUserMap.get(userConfig.email.toLowerCase());

    if (!uid) {
      const { data: authUser } = await supabase.auth.admin.createUser({
        email: userConfig.email,
        password: 'FlowDesk!2026',
        email_confirm: true,
        user_metadata: { full_name: userConfig.name, role: userConfig.role },
      }).catch(() => ({ data: { user: null } }));
      uid = authUser?.user?.id;
    }

    if (uid) {
      await supabase.from('profiles').upsert({
        id: uid,
        email: userConfig.email,
        full_name: userConfig.name,
        role: userConfig.role as any,
        team: userConfig.team,
        avatar_url: faker.image.avatar(),
      });
      userIds.push({ id: uid, email: userConfig.email, name: userConfig.name, role: userConfig.role, team: userConfig.team });
    }
  }

  let employees = userIds.filter(u => u.role === 'employee');
  let l1Agents = userIds.filter(u => u.role === 'l1_agent');
  let l2Techs = userIds.filter(u => u.role === 'l2_technician');

  if (employees.length === 0 || l1Agents.length === 0 || l2Techs.length === 0) {
    const { data: dbProfiles } = await supabase.from('profiles').select('id, email, full_name, role, team');
    if (dbProfiles && dbProfiles.length > 0) {
      employees = dbProfiles.filter((p: any) => p.role === 'employee').map((p: any) => ({ id: p.id, email: p.email, name: p.full_name, role: p.role, team: p.team }));
      l1Agents = dbProfiles.filter((p: any) => p.role === 'l1_agent').map((p: any) => ({ id: p.id, email: p.email, name: p.full_name, role: p.role, team: p.team }));
      l2Techs = dbProfiles.filter((p: any) => p.role === 'l2_technician').map((p: any) => ({ id: p.id, email: p.email, name: p.full_name, role: p.role, team: p.team }));
    }
  }

  const staff = [...l1Agents, ...l2Techs, ...userIds.filter(u => ['l1_agent', 'l2_technician', 'admin', 'manager'].includes(u.role))];
  const allUserFallback = userIds.length > 0 ? userIds : [{ id: '00000000-0000-0000-0000-000000000000', email: 'demo@demo.com', name: 'Demo User', role: 'employee' }];

  // 4. Assets (~12 assets)
  const assetTypes = [
    { type: 'Laptop', models: ['MacBook Pro 16"', 'MacBook Air M2', 'Dell XPS 15', 'Lenovo ThinkPad X1'] },
    { type: 'Monitor', models: ['Dell UltraSharp 27"', 'LG 34" Curved', 'Apple Studio Display'] },
    { type: 'Docking Station', models: ['CalDigit TS4', 'Dell Thunderbolt Dock WD19TBS'] },
    { type: 'Mobile Phone', models: ['iPhone 15 Pro', 'Samsung Galaxy S24'] },
  ];

  const createdAssets: any[] = [];
  for (let i = 1; i <= 12; i++) {
    const assetGroup = faker.helpers.arrayElement(assetTypes);
    const model = faker.helpers.arrayElement(assetGroup.models);
    const empPool = employees.length > 0 ? employees : (staff.length > 0 ? staff : allUserFallback);
    const assignedUser = faker.helpers.arrayElement(empPool);
    const purchaseDate = faker.date.past({ years: 2 });
    const warrantyExpiry = new Date(purchaseDate);
    warrantyExpiry.setFullYear(warrantyExpiry.getFullYear() + (i % 3 === 0 ? 1 : 3)); // some expiring soon

    const { data: asset } = await supabase.from('assets').insert({
      asset_tag: `AST-${10000 + i}`,
      type: assetGroup.type,
      model,
      serial_number: faker.string.alphanumeric({ length: 12 }).toUpperCase(),
      purchase_date: purchaseDate.toISOString().split('T')[0],
      warranty_expiry: warrantyExpiry.toISOString().split('T')[0],
      assigned_to: assignedUser.id,
      status: 'active',
    }).select().single();

    if (asset) createdAssets.push(asset);
  }

  // Truncate tickets and events to prevent duplicates
  await supabase.from('ticket_events').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('tickets').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  // 5. Generate ~40 Tickets across last 90 days
  console.log('🎫 Seeding ~40 Tickets with realistic SLA compliance...');

  const ticketTitles: Record<string, string[]> = {
    incident: [
      'VPN client disconnecting frequently',
      'Laptop overheating and fan noise',
      'Printer on 4th floor jammed',
      'Slack app crashes on startup',
      'Second monitor not detected',
      'Outlook email sync failure',
      'Keyboard keys sticking',
      'Wi-Fi signal drops in Conference Room B',
    ],
    warranty_claim: [
      'Flickering screen lines on MacBook Pro',
      'Battery drain under 1 hour usage',
      'Trackpad unresponsive to touch',
      'Power adapter spark & failure',
    ],
    vendor_rma: [
      'Docking station HDMI port dead',
      'External SSD unreadable sector error',
      'Wireless headset microphone noise',
    ],
    access_request: [
      'Access needed to AWS Staging Environment',
      'Figma Organization Team Invite',
      'GitHub Organization Developer Role',
      'Jira Administrator permissions request',
      'Salesforce CRM Lead Manager License',
    ],
    security_incident: [
      'Suspicious phishing email targeting Finance',
      'Unidentified login alert from overseas IP',
      'Lost company phone in transit',
      'Malware alert detected by EDR on workstation',
    ],
  };

  const slaResolveMins: Record<string, number> = {
    low: 2880,
    medium: 1440,
    high: 240,
    critical: 60,
  };

  const now = new Date();
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(now.getDate() - 90);

  for (let i = 0; i < 40; i++) {
    const type = faker.helpers.weightedArrayElement([
      { weight: 55, value: 'incident' },
      { weight: 20, value: 'access_request' },
      { weight: 12, value: 'warranty_claim' },
      { weight: 8, value: 'vendor_rma' },
      { weight: 5, value: 'security_incident' },
    ]);

    const priority = faker.helpers.weightedArrayElement([
      { weight: 50, value: 'medium' },
      { weight: 25, value: 'low' },
      { weight: 18, value: 'high' },
      { weight: 7, value: 'critical' },
    ]);

    const status = faker.helpers.weightedArrayElement([
      { weight: 55, value: 'resolved' },
      { weight: 15, value: 'in_progress' },
      { weight: 10, value: 'new' },
      { weight: 10, value: 'escalated' },
      { weight: 5, value: 'on_hold' },
      { weight: 3, value: 'closed' },
      { weight: 2, value: 'reopened' },
    ]);

    const requesterPool = employees.length > 0 ? employees : (staff.length > 0 ? staff : allUserFallback);
    const requester = faker.helpers.arrayElement(requesterPool);
    const createdAt = faker.date.between({ from: ninetyDaysAgo, to: now });
    
    // SLA calculation
    const resolveMins = slaResolveMins[priority];
    const slaDueAt = new Date(createdAt.getTime() + resolveMins * 60 * 1000);

    // Intentional 12% SLA breaches
    const shouldBreach = faker.number.int({ min: 1, max: 100 }) <= 12;

    let firstResponseAt: Date | null = null;
    let resolvedAt: Date | null = null;
    let closedAt: Date | null = null;

    if (status !== 'new') {
      // First response within 5m to 2h after creation
      firstResponseAt = new Date(createdAt.getTime() + faker.number.int({ min: 5, max: 120 }) * 60 * 1000);
      if (firstResponseAt > now) firstResponseAt = new Date(now.getTime() - 1000);
    }

    if (['resolved', 'closed'].includes(status)) {
      if (shouldBreach) {
        // Resolved AFTER slaDueAt
        resolvedAt = new Date(slaDueAt.getTime() + faker.number.int({ min: 30, max: 1440 }) * 60 * 1000);
      } else {
        // Resolved BEFORE slaDueAt
        const minTime = (firstResponseAt || createdAt).getTime();
        const rawMaxTime = Math.min(slaDueAt.getTime(), now.getTime());
        const maxTime = Math.max(minTime + 60000, rawMaxTime);
        resolvedAt = new Date(faker.number.int({ min: minTime, max: maxTime }));
      }
      if (resolvedAt > now) resolvedAt = new Date(now.getTime() - 2000);
      if (status === 'closed') {
        closedAt = new Date(resolvedAt.getTime() + faker.number.int({ min: 60, max: 1440 }) * 60 * 1000);
      }
    }

    // Selected team and assignee
    let teamName = 'IT Support (L1)';
    if (type === 'warranty_claim' || type === 'vendor_rma') teamName = 'Asset & Warranty (L2)';
    else if (type === 'access_request') teamName = 'Identity & Access (L2)';
    else if (type === 'security_incident') teamName = 'Security (L2)';
    if (status === 'escalated') teamName = 'Asset & Warranty (L2)';

    const staffPool = staff.length > 0 ? staff : allUserFallback;
    const assignee = status === 'new' ? null : faker.helpers.arrayElement(staffPool);

    // Asset linkage for hardware types
    const asset = ['warranty_claim', 'vendor_rma'].includes(type) && createdAssets.length > 0
      ? faker.helpers.arrayElement(createdAssets)
      : null;

    const titleOptions = ticketTitles[type] || ticketTitles.incident;
    const title = faker.helpers.arrayElement(titleOptions);
    const category = type === 'warranty_claim' || type === 'vendor_rma' ? 'Hardware'
      : type === 'access_request' ? 'Access'
      : type === 'security_incident' ? 'Security'
      : faker.helpers.arrayElement(['Hardware', 'Software', 'Network']);

    const details: Record<string, any> = {};
    if (asset) {
      details.asset_id = asset.id;
      details.serial_number = asset.serial_number;
      details.purchase_date = asset.purchase_date;
      details.fault_description = faker.lorem.sentence();
    }
    if (type === 'vendor_rma') {
      details.rma_number = `RMA-${faker.string.alphanumeric({ length: 8 }).toUpperCase()}`;
      details.vendor = faker.helpers.arrayElement(['Apple', 'Dell', 'Lenovo', 'CalDigit']);
    }
    if (type === 'access_request') {
      details.system_name = faker.helpers.arrayElement(['AWS Staging', 'Figma Org', 'GitHub Enterprise', 'Salesforce CRM']);
      details.access_level = faker.helpers.arrayElement(['Read-Only', 'Developer', 'Admin', 'Manager']);
      details.manager_approval = true;
    }
    if (type === 'security_incident') {
      details.severity = priority;
      details.affected_systems = faker.helpers.arrayElement(['Email Gateway', 'Endpoint EDR', 'SSO IdP']);
      details.data_impacted = false;
    }

    const { data: ticket, error: ticketErr } = await supabase.from('tickets').insert({
      title,
      description: faker.lorem.paragraph(),
      type,
      category,
      priority,
      status,
      requester_id: requester.id,
      assigned_to: assignee?.id || null,
      team: teamName,
      asset_id: asset?.id || null,
      details,
      sla_due_at: slaDueAt.toISOString(),
      first_response_at: firstResponseAt?.toISOString() || null,
      resolved_at: resolvedAt?.toISOString() || null,
      closed_at: closedAt?.toISOString() || null,
      reopened_count: status === 'reopened' ? 1 : 0,
      created_at: createdAt.toISOString(),
      updated_at: (closedAt || resolvedAt || firstResponseAt || createdAt).toISOString(),
    }).select().single();

    if (ticket) {
      // Build Audit Event Chain
      await supabase.from('ticket_events').insert({
        ticket_id: ticket.id,
        actor_id: requester.id,
        event_type: 'created',
        note: `Ticket opened by ${requester.name}`,
        created_at: createdAt.toISOString(),
      });

      if (assignee) {
        await supabase.from('ticket_events').insert({
          ticket_id: ticket.id,
          actor_id: assignee.id,
          event_type: 'assignment',
          from_value: 'Unassigned',
          to_value: assignee.name,
          note: `Assigned to ${assignee.name}`,
          created_at: (firstResponseAt || createdAt).toISOString(),
        });
      }

      if (status === 'escalated') {
        await supabase.from('ticket_events').insert({
          ticket_id: ticket.id,
          actor_id: l1Agents[0]?.id || requester.id,
          event_type: 'escalation',
          from_value: 'IT Support (L1)',
          to_value: teamName,
          note: 'Escalated complex issue to L2 engineering',
          created_at: (firstResponseAt || createdAt).toISOString(),
        });
      }

      if (resolvedAt) {
        await supabase.from('ticket_events').insert({
          ticket_id: ticket.id,
          actor_id: assignee?.id || staff[0].id,
          event_type: 'resolved',
          from_value: 'in_progress',
          to_value: 'resolved',
          note: 'Issue resolved and verified with user',
          created_at: resolvedAt.toISOString(),
        });
      }

      if (closedAt) {
        await supabase.from('ticket_events').insert({
          ticket_id: ticket.id,
          actor_id: assignee?.id || staff[0].id,
          event_type: 'closed',
          from_value: 'resolved',
          to_value: 'closed',
          note: 'Ticket closed automatically after verification period',
          created_at: closedAt.toISOString(),
        });
      }
    }
  }

  console.log('✅ FlowDesk Database Seeding Completed Successfully!');
}
