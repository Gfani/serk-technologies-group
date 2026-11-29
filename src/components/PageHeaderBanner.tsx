interface Props {
  title: string;
  as?: 'h1' | 'p';
}

export default function PageHeaderBanner({ title, as: Title = 'h1' }: Props) {
  return (
    <div className="serk-page-header-banner">
      <Title>{title}</Title>
    </div>
  );
}
