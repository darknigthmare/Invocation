using UnrealBuildTool;
public class Abyssarium : ModuleRules {
 public Abyssarium(ReadOnlyTargetRules Target) : base(Target) {
  PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
  PublicDependencyModuleNames.AddRange(new string[] {"Core","CoreUObject","Engine","InputCore","Json","JsonUtilities","UMG","Niagara","ProceduralMeshComponent"});
  PrivateDependencyModuleNames.AddRange(new string[] {"Slate","SlateCore"});
 }
}
