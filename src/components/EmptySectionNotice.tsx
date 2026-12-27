interface EmptySectionNoticeProps {
  title: string;
  description: string;
  onOpenAdmin?: () => void;
  actionLabel?: string;
}

export function EmptySectionNotice({
  title,
  description,
  onOpenAdmin,
  actionLabel = 'الانتقال إلى لوحة الإدارة',
}: EmptySectionNoticeProps) {
  return (
    <div className="bg-[#F7EEE2]/65 border border-[#E4D5C3] px-6 py-10 sm:px-10 sm:py-12 text-center max-w-2xl mx-auto">
      <h3 className="font-display text-2xl text-[#4B2672] mb-2">{title}</h3>
      <p className="text-sm sm:text-base text-[#5C464C] leading-relaxed">{description}</p>
      {onOpenAdmin && (
        <button
          type="button"
          onClick={onOpenAdmin}
          className="mt-6 inline-flex items-center justify-center px-5 py-2 border border-[#8F1D24]/35 text-[#8F1D24] text-sm font-medium hover:bg-[#8F1D24] hover:text-[#FFF8EF] transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
