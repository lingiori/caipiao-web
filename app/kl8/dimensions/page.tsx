import DimensionExplorer from "@/components/DimensionExplorer";

/** 快乐8维度单号推荐页面。 */
export default function Kl8DimensionsPage() {
  return (
    <DimensionExplorer
      title="快乐8 维度单号推荐"
      sourceLabel="kl8_dimension_step"
      apiEndpoint="/api/dimensions"
      maxCreatedateEndpoint="/api/dimensions/max-createdate"
    />
  );
}
