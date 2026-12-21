import * as migration_20260928_142443_initial from './20260928_142443_initial';
import * as migration_20260929_143121_add_pages_theme_roles from './20260929_143121_add_pages_theme_roles';
import * as migration_20260930_094212_add_structures from './20260930_094212_add_structures';
import * as migration_20260930_100719_add_page_template from './20260930_100719_add_page_template';
import * as migration_20261003_070539_add_theme_logo from './20261003_070539_add_theme_logo';
import * as migration_20261003_073413_add_theme_favicon from './20261003_073413_add_theme_favicon';
import * as migration_20261012_153224_add_posts from './20261012_153224_add_posts';
import * as migration_20261013_192611_add_media_image_sizes from './20261013_192611_add_media_image_sizes';
import * as migration_20261013_192901_extend_media_image_sizes from './20261013_192901_extend_media_image_sizes';
import * as migration_20261024_201751_add_media_source_repo from './20261024_201751_add_media_source_repo';
import * as migration_20261030_090502_add_post_slides from './20261030_090502_add_post_slides';
import * as migration_20261110_120000_add_theme_tracking from './20261110_120000_add_theme_tracking';
import * as migration_20261110_121500_add_theme_consent from './20261110_121500_add_theme_consent';
import * as migration_20261124_203038_add_theme_meta_lang_noindex from './20261124_203038_add_theme_meta_lang_noindex';
import * as migration_20261126_212949_add_jobs from './20261126_212949_add_jobs';
import * as migration_20261207_120000_fix_formatted_link_attributes from './20261207_120000_fix_formatted_link_attributes';
import * as migration_20261219_110710_add_media_image_metadata from './20261219_110710_add_media_image_metadata';
import * as migration_20261219_111209_add_media_visibility_projection from './20261219_111209_add_media_visibility_projection';
import * as migration_20261219_111623_add_media_kind from './20261219_111623_add_media_kind';
import * as migration_20261219_130000_remove_legacy_media_image_sizes from './20261219_130000_remove_legacy_media_image_sizes';
import * as migration_20261221_101052_schema_drift_probe from './20261221_101052_schema_drift_probe';

export const migrations = [
  {
    up: migration_20260928_142443_initial.up,
    down: migration_20260928_142443_initial.down,
    name: '20260928_142443_initial',
  },
  {
    up: migration_20260929_143121_add_pages_theme_roles.up,
    down: migration_20260929_143121_add_pages_theme_roles.down,
    name: '20260929_143121_add_pages_theme_roles',
  },
  {
    up: migration_20260930_094212_add_structures.up,
    down: migration_20260930_094212_add_structures.down,
    name: '20260930_094212_add_structures',
  },
  {
    up: migration_20260930_100719_add_page_template.up,
    down: migration_20260930_100719_add_page_template.down,
    name: '20260930_100719_add_page_template',
  },
  {
    up: migration_20261003_070539_add_theme_logo.up,
    down: migration_20261003_070539_add_theme_logo.down,
    name: '20261003_070539_add_theme_logo',
  },
  {
    up: migration_20261003_073413_add_theme_favicon.up,
    down: migration_20261003_073413_add_theme_favicon.down,
    name: '20261003_073413_add_theme_favicon',
  },
  {
    up: migration_20261012_153224_add_posts.up,
    down: migration_20261012_153224_add_posts.down,
    name: '20261012_153224_add_posts',
  },
  {
    up: migration_20261013_192611_add_media_image_sizes.up,
    down: migration_20261013_192611_add_media_image_sizes.down,
    name: '20261013_192611_add_media_image_sizes',
  },
  {
    up: migration_20261013_192901_extend_media_image_sizes.up,
    down: migration_20261013_192901_extend_media_image_sizes.down,
    name: '20261013_192901_extend_media_image_sizes',
  },
  {
    up: migration_20261024_201751_add_media_source_repo.up,
    down: migration_20261024_201751_add_media_source_repo.down,
    name: '20261024_201751_add_media_source_repo',
  },
  {
    up: migration_20261030_090502_add_post_slides.up,
    down: migration_20261030_090502_add_post_slides.down,
    name: '20261030_090502_add_post_slides',
  },
  {
    up: migration_20261110_120000_add_theme_tracking.up,
    down: migration_20261110_120000_add_theme_tracking.down,
    name: '20261110_120000_add_theme_tracking',
  },
  {
    up: migration_20261110_121500_add_theme_consent.up,
    down: migration_20261110_121500_add_theme_consent.down,
    name: '20261110_121500_add_theme_consent',
  },
  {
    up: migration_20261124_203038_add_theme_meta_lang_noindex.up,
    down: migration_20261124_203038_add_theme_meta_lang_noindex.down,
    name: '20261124_203038_add_theme_meta_lang_noindex',
  },
  {
    up: migration_20261126_212949_add_jobs.up,
    down: migration_20261126_212949_add_jobs.down,
    name: '20261126_212949_add_jobs',
  },
  {
    up: migration_20261207_120000_fix_formatted_link_attributes.up,
    down: migration_20261207_120000_fix_formatted_link_attributes.down,
    name: '20261207_120000_fix_formatted_link_attributes',
  },
  {
    up: migration_20261219_110710_add_media_image_metadata.up,
    down: migration_20261219_110710_add_media_image_metadata.down,
    name: '20261219_110710_add_media_image_metadata',
  },
  {
    up: migration_20261219_111209_add_media_visibility_projection.up,
    down: migration_20261219_111209_add_media_visibility_projection.down,
    name: '20261219_111209_add_media_visibility_projection',
  },
  {
    up: migration_20261219_111623_add_media_kind.up,
    down: migration_20261219_111623_add_media_kind.down,
    name: '20261219_111623_add_media_kind',
  },
  {
    up: migration_20261219_130000_remove_legacy_media_image_sizes.up,
    down: migration_20261219_130000_remove_legacy_media_image_sizes.down,
    name: '20261219_130000_remove_legacy_media_image_sizes',
  },
  {
    up: migration_20261221_101052_schema_drift_probe.up,
    down: migration_20261221_101052_schema_drift_probe.down,
    name: '20261221_101052_schema_drift_probe'
  },
];
