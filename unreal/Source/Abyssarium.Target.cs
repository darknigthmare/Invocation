using UnrealBuildTool;
public class AbyssariumTarget : TargetRules {
 public AbyssariumTarget(TargetInfo Target) : base(Target) {
  Type = TargetType.Game;
  DefaultBuildSettings = BuildSettingsVersion.V5;
  ExtraModuleNames.Add("Abyssarium");
 }
}
