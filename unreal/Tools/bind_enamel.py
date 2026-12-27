"""Create the optional local shard material in Unreal Editor 5.6, after the fixed poses."""

FOLDER = "/Game/Abyssarium/Ritual"
NAME = "M_RitualEnamel"


def enamel_graph(unreal, material):
    """Match the additive pass of manifestation.js. UV0 holds edge and opacity."""
    lib = unreal.MaterialEditingLibrary
    material.set_editor_property("blend_mode", unreal.BlendMode.BLEND_ADDITIVE)
    material.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
    material.set_editor_property("two_sided", True)

    def node(cls, x, y, **properties):
        result = lib.create_material_expression(material, cls, x, y)
        if result is None:
            raise RuntimeError(f"Could not create {cls}")
        for key, value in properties.items():
            result.set_editor_property(key, value)
        return result

    def wire(a, b, slot=""):
        if not lib.connect_material_expressions(a, "", b, slot):
            raise RuntimeError(f"Missing material input {slot}")

    uv = node(unreal.MaterialExpressionTextureCoordinate, -1500, 40)
    edge = node(
        unreal.MaterialExpressionComponentMask, -1270, -50, r=True, g=False, b=False, a=False
    )
    opacity = node(
        unreal.MaterialExpressionComponentMask, -420, 300, r=False, g=True, b=False, a=False
    )
    wire(uv, edge)
    wire(uv, opacity)
    lip = node(unreal.MaterialExpressionSmoothStep, -1050, 0, const_min=0.86, const_max=0.99)
    wire(edge, lip, "Value")
    mask = node(unreal.MaterialExpressionMultiply, -830, 0, const_b=1.23)
    wire(lip, mask, "A")
    accent = node(
        unreal.MaterialExpressionVectorParameter,
        -850,
        -245,
        parameter_name=unreal.Name("Accent"),
        default_value=unreal.LinearColor(1, 0.53, 0.125, 1),
    )
    shine = node(unreal.MaterialExpressionMultiply, -590, -45)
    wire(accent, shine, "A")
    wire(mask, shine, "B")
    enamel = node(unreal.MaterialExpressionVertexColor, -590, -335)
    result = node(unreal.MaterialExpressionAdd, -310, -80)
    wire(enamel, result, "A")
    wire(shine, result, "B")
    for value, slot in (
        (result, unreal.MaterialProperty.MP_EMISSIVE_COLOR),
        (opacity, unreal.MaterialProperty.MP_OPACITY),
    ):
        if not lib.connect_material_property(value, "", slot):
            raise RuntimeError(f"Missing material output {slot}")
    lib.recompile_material(material)


def bind():
    import unreal

    assets = unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    bank = assets.load_asset(FOLDER + "/DA_RitualModels")
    if not isinstance(bank, unreal.InvocationRitualModels):
        raise ValueError("Import fixed watch poses first")
    if bank.get_editor_property("enamel") is not None:
        unreal.log("Keeping the assigned enamel.")
        return
    path = FOLDER + "/" + NAME
    if assets.does_asset_exist(path):
        material = assets.load_asset(path)
        if not isinstance(material, unreal.MaterialInterface):
            raise TypeError(f"Expected a material at {path}")
    else:
        material = tools.create_asset(NAME, FOLDER, unreal.Material, unreal.MaterialFactoryNew())
        if material is None:
            raise RuntimeError(f"Could not create {path}")
        enamel_graph(unreal, material)
        if not assets.save_loaded_asset(material, only_if_is_dirty=False):
            raise RuntimeError(f"Could not save {path}")
    bank.set_editor_property("enamel", material)
    if not assets.save_loaded_asset(bank, only_if_is_dirty=False):
        raise RuntimeError("Could not save the enamel binding")
    unreal.log("Enamel bound. Check the ritual without a Niagara graph.")


if __name__ == "__main__":
    bind()
