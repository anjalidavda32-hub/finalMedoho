const STORAGE_KEY = 'medoho_staff_list_v1';

const defaultStaffList = [
  {
    id: 'STF-001',
    name: 'Dr. Sarah Connor',
    role: 'Doctor',
    email: 'sarah.connor@medoho.com',
    mobile: '+91 9876543210',
    department: 'Cardiology',
    status: 'Active',
    verificationStatus: 'Verified',
    loginAccess: true,
    joinDate: '2025-01-15',
    username: 'dr.sarah',
    permissions: ['patients.view', 'appointments.manage', 'prescriptions.create', 'followups.manage']
  },
  {
    id: 'STF-002',
    name: 'James Wilson',
    role: 'Admin',
    email: 'james.admin@medoho.com',
    mobile: '+91 9876543211',
    department: 'Administration',
    status: 'Active',
    verificationStatus: 'Verified',
    loginAccess: true,
    joinDate: '2024-11-01',
    username: 'admin.james',
    permissions: ['patients.full', 'appointments.full', 'billing.full', 'staff.manage', 'reports.view', 'settings.manage']
  },
  {
    id: 'STF-003',
    name: 'Lily Evans',
    role: 'Receptionist',
    email: 'lily@medoho.com',
    mobile: '+91 9876543212',
    department: 'Front Desk',
    status: 'Inactive',
    verificationStatus: 'Pending',
    loginAccess: false,
    joinDate: '2026-02-10',
    username: 'lily.r',
    permissions: ['patients.view', 'patients.add', 'appointments.manage', 'billing.collect']
  }
];

const loadStaff = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultStaffList));
      return [...defaultStaffList];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...defaultStaffList];
    return parsed;
  } catch {
    return [...defaultStaffList];
  }
};

const saveStaff = (list) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
};

export let staffList = loadStaff();

export const getStaffList = () => {
  staffList = loadStaff();
  return [...staffList];
};
export const getStaffById = (id) => {
  staffList = loadStaff();
  return staffList.find(s => s.id === id);
};
export const addStaff = (staff) => {
  const effectiveDate = staff.registeredDate || staff.joinDate || new Date().toISOString().slice(0, 10);
  const newStaff = {
    ...staff,
    id: `STF-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
    joinDate: effectiveDate,
    registeredDate: effectiveDate
  };
  staffList.unshift(newStaff);
  saveStaff(staffList);
  return newStaff;
};
export const updateStaff = (id, data) => {
  staffList = staffList.map(s => s.id === id ? { ...s, ...data } : s);
  saveStaff(staffList);
};
export const deleteStaff = (id) => {
  staffList = staffList.filter(s => s.id !== id);
  saveStaff(staffList);
};
