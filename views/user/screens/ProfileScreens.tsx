"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Building2,
  CalendarDays,
  ChartPie,
  ChevronRight,
  Eye,
  EyeOff,
  IdCard,
  KeyRound,
  Languages,
  LogOut,
  Newspaper,
  SquarePen,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUpdateUserMutation } from "@/state/features/user/userApi";
import { useChangePasswordMutation } from "@/state/features/auth/authApi";
import { formatDate } from "../lib/format";
import { errorMessage, useAuthId, useMe } from "../lib/hooks";
import { mediaUrl } from "../lib/project";
import { statusLabel, statusTone } from "../lib/status";
import type { User } from "../lib/types";
import { Avatar, Badge, Button, Card, InfoRow, Spinner, rise } from "../ui/primitives";
import { ImagePicker, SelectInput, TextArea, TextInput } from "../ui/form";
import { Sheet, useToast } from "../ui/overlay";
import { HeaderIconButton, PageTitle, ScreenHeader, StickyFooter } from "../shell/ScreenHeader";
import { useLogout } from "../shell/PortalShell";
import { LanguageSwitch, useI18n } from "../i18n/I18nProvider";
import { MESSAGES, type Messages } from "../i18n/messages";

/* ------------------------------- Menu pieces ----------------------------- */

interface MenuItemProps {
  icon: LucideIcon;
  label: string;
  description?: string;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
}

function MenuItem({ icon: Icon, label, description, href, onClick, danger }: MenuItemProps) {
  const body = (
    <>
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", danger ? "bg-np-danger-soft text-np-danger" : "bg-np-primary-soft text-np-primary-dark")}>
        <Icon className="size-[19px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-[15px] font-semibold", danger ? "text-np-danger" : "text-np-text")}>{label}</span>
        {description && <span className="block text-[13px] text-np-muted">{description}</span>}
      </span>
      {!danger && <ChevronRight className="size-[18px] shrink-0 text-np-subtle" />}
    </>
  );
  const cls = "flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-np-surface-muted";
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

function MenuGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      {title && <p className="ml-1 text-[11px] font-semibold tracking-wide text-np-subtle">{title.toUpperCase()}</p>}
      <div className="divide-y divide-np-border overflow-hidden rounded-[20px] border border-np-border bg-white shadow-np">{children}</div>
    </div>
  );
}

//menu row with the English / বাংলা switch in place of a chevron
function LanguageRow() {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-np-primary-soft text-np-primary-dark">
        <Languages className="size-[19px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-np-text">{t.lang.label}</span>
        <span className="block text-[13px] text-np-muted">{t.lang.description}</span>
      </span>
      <LanguageSwitch className="w-full sm:w-52" />
    </div>
  );
}

/* ---------------------------------- Profile ------------------------------ */

export function ProfileScreen() {
  const { t } = useI18n();
  const { user } = useMe();
  const logout = useLogout();
  const [confirm, setConfirm] = useState(false);

  return (
    <div>
      <PageTitle title={t.profile.title} />

      <div {...rise(0)} className="relative flex animate-np-rise items-center gap-4 overflow-hidden rounded-[28px] bg-gradient-to-br from-np-deep via-np-mid to-np-primary p-5 text-white sm:p-6">
        <span aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-56 rounded-full border-[30px] border-white/[0.06]" />
        <Avatar name={user?.fullName} photo={user?.photo} size={76} ring />
        <div className="relative min-w-0 flex-1 space-y-0.5">
          <p className="truncate text-xl font-bold">{user?.fullName}</p>
          <p className="truncate text-[13px] text-white/80">{user?.email}</p>
          <p className="text-[13px] text-white/80">
            {user?.mobile} · {user ? t.profile.member(user.serial) : ""}
          </p>
          {!!user?.verifyStatus && (
            <div className="pt-2">
              <Badge
                label={user.verifyStatus === "APPROVED" ? t.profile.verified : t.profile.kyc(statusLabel(user.verifyStatus))}
                tone={statusTone(user.verifyStatus)}
              />
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
        <div {...rise(1)} className="animate-np-rise space-y-5">
          <MenuGroup title={t.profile.account}>
            <MenuItem icon={IdCard} label={t.profile.personalDetails} description={t.profile.personalDetailsDesc} href="/user/profile/details" />
            <MenuItem icon={SquarePen} label={t.profile.editProfile} href="/user/profile/edit" />
            <MenuItem icon={KeyRound} label={t.profile.changePassword} href="/user/profile/password" />
          </MenuGroup>
          <MenuGroup title={t.profile.investing}>
            <MenuItem icon={ChartPie} label={t.profile.myPortfolio} href="/user/portfolio" />
            <MenuItem icon={CalendarDays} label={t.nav.returns} href="/user/returns" />
            <MenuItem icon={Wallet} label={t.nav.wallet} href="/user/wallet" />
          </MenuGroup>
        </div>
        <div {...rise(2)} className="animate-np-rise space-y-5">
          <MenuGroup title={t.profile.preferences}>
            <LanguageRow />
          </MenuGroup>
          <MenuGroup title={t.profile.more}>
            <MenuItem icon={Newspaper} label={t.nav.insights} href="/blogs" />
            <MenuItem icon={Building2} label={t.profile.applyFunding} description={t.profile.applyFundingDesc} href="/investor-signup" />
          </MenuGroup>
          <MenuGroup>
            <MenuItem icon={LogOut} label={t.nav.logout} onClick={() => setConfirm(true)} danger />
          </MenuGroup>
          <p className="text-center text-[13px] text-np-subtle">{t.profile.footer}</p>
        </div>
      </div>

      <Sheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t.profile.logoutTitle}
        footer={
          <>
            <Button variant="outline" block onClick={() => setConfirm(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="danger" block icon={LogOut} onClick={logout}>
              {t.nav.logout}
            </Button>
          </>
        }
      >
        <p className="text-[15px] text-np-muted">{t.profile.logoutMsg}</p>
      </Sheet>
    </div>
  );
}

/* ------------------------------ Personal details ------------------------- */

//read-only view of every KYC field
function UserDetailsCards({ user }: { user: User }) {
  const { t } = useI18n();
  const d = t.details;
  const groups: { key: string; title: string; rows: [string, string | null | undefined][] }[] = [
    {
      key: "personal",
      title: d.personal,
      rows: [
        [d.fullName, user.fullName],
        [d.email, user.email],
        [d.mobile, user.mobile],
        [d.nid, user.nid],
        [d.gender, user.gender ? (d.genders[user.gender] ?? user.gender) : user.gender],
        [d.bloodGroup, user.bloodGroup],
        [d.fatherName, user.fatherName],
        [d.motherName, user.motherName],
        [d.profession, user.currentProfession],
        [d.facebook, user.facebook],
        [d.address, user.address],
        [d.memberSince, formatDate(user.createAt)],
      ],
    },
    {
      key: "nominee",
      title: d.nominee,
      rows: [
        [d.name, user.nomineeName],
        [d.relation, user.nomineeRelation],
        [d.mobile, user.nomineeMobile],
      ],
    },
    {
      key: "bank",
      title: d.bankAccount,
      rows: [
        [d.accountName, user.bankAccountName],
        [d.accountNumber, user.bankAccountNo],
        [d.bank, user.bankName],
        [d.branch, user.branchName],
        [d.routingNo, user.routingNo],
      ],
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
      {groups.map((g, i) => (
        <Card key={g.key} {...rise(i)} className={cn("animate-np-rise", i === 0 && "lg:row-span-2")}>
          <h3 className="mb-1 text-[17px] font-bold">{g.title}</h3>
          {g.rows.map(([label, value], j) => (
            <InfoRow key={label} label={label} value={value ?? undefined} last={j === g.rows.length - 1} />
          ))}
        </Card>
      ))}
    </div>
  );
}

export function ProfileDetailsScreen() {
  const { t } = useI18n();
  const { user } = useMe();
  return (
    <>
      <ScreenHeader
        title={t.profile.personalDetails}
        back="/user/profile"
        right={
          <HeaderIconButton href="/user/profile/edit" label={t.profile.editProfile}>
            <SquarePen className="size-5" />
          </HeaderIconButton>
        }
      />
      {user ? <UserDetailsCards user={user} /> : <Spinner />}
    </>
  );
}

/* -------------------------------- Edit profile --------------------------- */

//same rules as signup and the mobile app; editing is forgiving about gaps,
//but anything filled in must still be well-formed. Built per language so the
//error messages follow the portal language.
const BD_MOBILE = /^01[3-9]\d{8}$/;
const optional = z.string().trim();
const optionalMatching = (re: RegExp, message: string) => z.string().trim().refine((v) => v === "" || re.test(v), message);

const makeProfileSchema = (m: Messages["editProfile"]) =>
  z.object({
    fullName: z.string().trim().min(3, m.errFullName),
    mobile: z.string().trim().regex(BD_MOBILE, m.errMobile),
    fatherName: optional,
    motherName: optional,
    nid: optionalMatching(/^(\d{10}|\d{13}|\d{17})$/, m.errNid),
    gender: optional,
    bloodGroup: optional,
    currentProfession: optional,
    facebook: optional,
    address: optional,
    nomineeName: optional,
    nomineeRelation: optional,
    nomineeMobile: optionalMatching(BD_MOBILE, m.errMobileShort),
    bankAccountName: optional,
    bankAccountNo: optionalMatching(/^\d{6,20}$/, m.errAccount),
    bankName: optional,
    branchName: optional,
    routingNo: optionalMatching(/^\d{9}$/, m.errRouting),
  });

type ProfileForm = z.infer<ReturnType<typeof makeProfileSchema>>;
const FIELDS = Object.keys(makeProfileSchema(MESSAGES.en.editProfile).shape) as (keyof ProfileForm)[];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((g) => ({ label: g, value: g }));

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="space-y-4">
      <p className="text-[11px] font-semibold tracking-wide text-np-primary-dark">{title.toUpperCase()}</p>
      {children}
    </Card>
  );
}

export function EditProfileScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const userId = useAuthId();
  const { user } = useMe();
  const [update, { isLoading }] = useUpdateUserMutation();
  const [photo, setPhoto] = useState<File | null>(null);

  const schema = useMemo(() => makeProfileSchema(t.editProfile), [t]);
  //stored values stay "Male" / "Female" - only the labels translate
  const genders = Object.entries(t.details.genders).map(([value, label]) => ({ label, value }));

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileForm>({ resolver: zodResolver(schema) });

  //fill the form once the profile arrives (nulls become empty strings)
  useEffect(() => {
    if (!user) return;
    reset(Object.fromEntries(FIELDS.map((k) => [k, (user[k] as string | null | undefined) ?? ""])) as ProfileForm);
  }, [user, reset]);

  const save = handleSubmit(async (values) => {
    const form = new FormData();
    FIELDS.forEach((k) => form.append(k, values[k]));
    if (photo) form.append("photo", photo);
    const res = await update({ id: userId, data: form });
    if ("error" in res) {
      toast.error(t.editProfile.saveFailed, errorMessage(res.error));
      return;
    }
    toast.success(t.editProfile.updated);
    router.push("/user/profile");
  });

  if (!user) {
    return (
      <>
        <ScreenHeader title={t.profile.editProfile} back="/user/profile" />
        <Spinner />
      </>
    );
  }

  const e = (k: keyof ProfileForm) => errors[k]?.message;
  const d = t.details;

  return (
    <form onSubmit={save} className="mx-auto max-w-3xl">
      <ScreenHeader title={t.profile.editProfile} back="/user/profile" />

      <div className="space-y-4">
        <div className="flex justify-center py-2">
          <ImagePicker shape="circle" label={t.editProfile.changePhoto} value={photo} onChange={setPhoto} existingUrl={mediaUrl(user.photo)} />
        </div>

        <Section title={d.personal}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput label={d.fullName} required {...register("fullName")} error={e("fullName")} />
            <TextInput label={d.mobile} required inputMode="tel" maxLength={11} {...register("mobile")} error={e("mobile")} />
            <TextInput label={d.nid} inputMode="numeric" maxLength={17} {...register("nid")} error={e("nid")} />
            <div className="grid grid-cols-2 gap-3">
              <SelectInput label={d.gender} placeholder={t.common.select} options={genders} {...register("gender")} />
              <SelectInput label={d.bloodGroup} placeholder={t.common.select} options={BLOOD_GROUPS} {...register("bloodGroup")} />
            </div>
            <TextInput label={d.fatherName} {...register("fatherName")} />
            <TextInput label={d.motherName} {...register("motherName")} />
            <TextInput label={d.profession} {...register("currentProfession")} />
            <TextInput label={d.facebookLink} type="url" {...register("facebook")} />
          </div>
          <TextArea label={d.address} {...register("address")} />
        </Section>

        <Section title={d.nominee}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <TextInput label={d.nomineeName} {...register("nomineeName")} />
            <TextInput label={d.relation} {...register("nomineeRelation")} />
            <TextInput label={d.nomineeMobile} inputMode="tel" maxLength={11} {...register("nomineeMobile")} error={e("nomineeMobile")} />
          </div>
        </Section>

        <Section title={d.bankAccount}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput label={d.accountName} {...register("bankAccountName")} />
            <TextInput label={d.accountNumber} inputMode="numeric" {...register("bankAccountNo")} error={e("bankAccountNo")} />
            <TextInput label={d.bankName} {...register("bankName")} />
            <TextInput label={d.branchName} {...register("branchName")} />
            <TextInput label={d.routingNo} inputMode="numeric" maxLength={9} {...register("routingNo")} error={e("routingNo")} />
          </div>
        </Section>

        <p className="text-center text-[13px] text-np-subtle">{t.editProfile.emailNote}</p>
      </div>

      <StickyFooter>
        <Button type="submit" size="lg" block loading={isLoading} disabled={!isDirty && !photo}>
          {t.editProfile.save}
        </Button>
      </StickyFooter>
    </form>
  );
}

/* ------------------------------ Change password -------------------------- */

const makeChangePasswordSchema = (m: Messages["password"]) =>
  z
    .object({
      oldPassword: z.string().min(6, m.errCurrent),
      newPassword: z
        .string()
        .min(6, m.errMin)
        .regex(/[A-Za-z]/, m.errLetter)
        .regex(/\d/, m.errNumber),
      confirmPassword: z.string().min(1, m.errConfirm),
    })
    .refine((v) => v.newPassword === v.confirmPassword, { message: m.errMismatch, path: ["confirmPassword"] })
    .refine((v) => v.newPassword !== v.oldPassword, { message: m.errReused, path: ["newPassword"] });

type ChangePasswordForm = z.infer<ReturnType<typeof makeChangePasswordSchema>>;

export function ChangePasswordScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const userId = useAuthId();
  const [change, { isLoading }] = useChangePasswordMutation();
  const [show, setShow] = useState(false);

  const schema = useMemo(() => makeChangePasswordSchema(t.password), [t]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordForm>({
    resolver: zodResolver(schema),
    defaultValues: { oldPassword: "", newPassword: "", confirmPassword: "" },
  });

  const submit = handleSubmit(async ({ oldPassword, newPassword }) => {
    if (!userId) return;
    const res = await change({ userId, oldPassword, newPassword });
    if ("error" in res) {
      const msg = errorMessage(res.error, t.password.failed);
      //the API answers a wrong current password with a plain (English) message
      if (msg.toLowerCase().includes("old password")) setError("oldPassword", { message: t.password.errIncorrect });
      toast.error(t.password.failed, msg);
      return;
    }
    toast.success(t.password.changed);
    router.push("/user/profile");
  });

  const type = show ? "text" : "password";

  return (
    <form onSubmit={submit} className="mx-auto max-w-md">
      <ScreenHeader title={t.password.title} back="/user/profile" />
      <Card className="space-y-4">
        <p className="text-[15px] text-np-muted">{t.password.hint}</p>
        <TextInput label={t.password.current} type={type} autoComplete="current-password" {...register("oldPassword")} error={errors.oldPassword?.message} />
        <TextInput label={t.password.new} type={type} autoComplete="new-password" {...register("newPassword")} error={errors.newPassword?.message} />
        <TextInput label={t.password.confirm} type={type} autoComplete="new-password" {...register("confirmPassword")} error={errors.confirmPassword?.message} />
        <button type="button" onClick={() => setShow((s) => !s)} className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-np-primary-dark">
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          {show ? t.password.hide : t.password.show}
        </button>
        <Button type="submit" size="lg" block icon={KeyRound} loading={isLoading}>
          {t.password.update}
        </Button>
      </Card>
    </form>
  );
}
