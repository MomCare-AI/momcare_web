import styles from "@/shared/auth/authStage.module.css";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className={styles.backdrop}>{children}</div>;
}
