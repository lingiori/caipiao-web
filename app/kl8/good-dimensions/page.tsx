import DimensionExplorer from "@/components/DimensionExplorer";
import { GOOD_DIMENSION_DEFAULT_SORT } from "@/lib/good-dimension-query";

/** 快乐8好维度推荐页面，默认按推荐号倒序。 */
export default function Kl8GoodDimensionsPage() {
  return (
    <DimensionExplorer
      title="快乐8 好维度推荐"
      sourceLabel="kl8_good_dimension_daily"
      apiEndpoint="/api/good-dimensions"
      maxCreatedateEndpoint="/api/good-dimensions/max-createdate"
      defaultSort={GOOD_DIMENSION_DEFAULT_SORT}
    />
  );
}
