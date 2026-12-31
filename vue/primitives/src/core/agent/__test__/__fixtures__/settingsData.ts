export type MemberRole = 'Owner' | 'Admin' | 'Editor' | 'Viewer';

export interface WorkspaceMember {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
}

export const INITIAL_PLANS = [
  { value: 'starter', label: 'Starter' },
  { value: 'pro', label: 'Pro' },
  { value: 'enterprise', label: 'Enterprise' },
] as const;

const MEMBER_NAMES: ReadonlyArray<readonly [string, MemberRole]> = [
  ['Ada Lovelace', 'Owner'],
  ['Alan Turing', 'Admin'],
  ['Grace Hopper', 'Admin'],
  ['Jordan Lee', 'Editor'],
  ['Margaret Hamilton', 'Editor'],
  ['Barbara Liskov', 'Editor'],
  ['Donald Knuth', 'Viewer'],
  ['Ken Thompson', 'Editor'],
  ['Dennis Ritchie', 'Viewer'],
  ['Frances Allen', 'Editor'],
  ['Leslie Lamport', 'Viewer'],
  ['Radia Perlman', 'Editor'],
  ['Shafi Goldwasser', 'Viewer'],
  ['Tim Berners-Lee', 'Viewer'],
  ['Linus Torvalds', 'Editor'],
  ['Adele Goldberg', 'Viewer'],
  ['John Carmack', 'Editor'],
  ['Sophie Wilson', 'Viewer'],
  ['Yukihiro Matsumoto', 'Viewer'],
  ['Guido van Rossum', 'Viewer'],
  ['Anders Hejlsberg', 'Editor'],
  ['Bjarne Stroustrup', 'Viewer'],
  ['Brendan Eich', 'Viewer'],
  ['Hedy Lamarr', 'Viewer'],
];

export function createInitialMembers(): WorkspaceMember[] {
  return MEMBER_NAMES.map(([name, role], index) => {
    const handle = name.toLowerCase().replaceAll(/[^a-z]+/g, '.');
    return {
      id: `m-${index + 1}`,
      name,
      email: `${handle}@acme.dev`,
      role,
    };
  });
}

export interface NotificationSettings {
  securityAlerts: boolean;
  loginAnomalies: boolean;
  deploySummaries: boolean;
  incidentUpdates: boolean;
  productDigest: boolean;
  partnerOffers: boolean;
}

export function createInitialNotifications(): NotificationSettings {
  return {
    securityAlerts: true,
    loginAnomalies: true,
    deploySummaries: true,
    incidentUpdates: false,
    productDigest: false,
    partnerOffers: false,
  };
}
