using UnrealBuildTool;
public class AbyssariumEditorTarget : TargetRules {
 public AbyssariumEditorTarget(TargetInfo Target) : base(Target) {
  Type = TargetType.Editor;
  DefaultBuildSettings = BuildSettingsVersion.V5;
  ExtraModuleNames.Add("Abyssarium");
 }
}
