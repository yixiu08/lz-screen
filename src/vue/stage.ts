import { defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { PropType } from 'vue';
import screenjs from '../index';
import type { CreateStageOptions, PresetId, RendererId, ScreenType } from '../types';

/**
 * Vue 3 wrapper. `vue` is an optional peer dependency; the canvas core does not import it.
 */
export const LongzhuStage = defineComponent({
  name: 'LongzhuStage',
  props: {
    type: { type: String as PropType<ScreenType>, required: true },
    preset: { type: String as PropType<PresetId>, default: undefined },
    locale: { type: String as PropType<CreateStageOptions['locale']>, default: undefined },
    env: { type: String, default: undefined },
    renderer: { type: String as PropType<RendererId>, default: undefined },
  },
  setup(props) {
    const canvas = ref<HTMLCanvasElement | null>(null);
    let stop = () => {};

    function mount() {
      stop();
      if (!canvas.value) return;
      const session = screenjs.createStage(canvas.value, {
        type: props.type,
        preset: props.preset,
        locale: props.locale,
        env: props.env,
        renderer: props.renderer,
      });
      stop = () => session.destroy();
    }

    onMounted(mount);
    watch(() => [props.type, props.preset, props.locale, props.env, props.renderer], mount);
    onBeforeUnmount(() => stop());

    return () => h('canvas', { ref: canvas, 'aria-label': 'live overlay' });
  },
});
